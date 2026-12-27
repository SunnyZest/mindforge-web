<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { resumeApi } from '@/api/resume'
import {
  ChatComposer,
  ChatMessageList,
  ChatNewDialog,
  ChatSidebar,
  ChatSourceDialog,
  hasStoredAgentPreference,
  shouldEnableAgentForNewUser,
  useChatSession,
  useStreamChat,
} from '@/features/chat'

const route = useRoute()
const router = useRouter()

const session = useChatSession()
const stream = useStreamChat()

const msgListRef = ref<InstanceType<typeof ChatMessageList>>()
/** 首次发送时静默建会话的占位状态：期间禁止重复提交，并让消息区显示「正在理解…」 */
const creating = ref(false)
/** 简历份数：null = 还没查到 / 查询失败（按「有简历」的通用文案处理，避免误报新用户） */
const resumeCount = ref<number | null>(null)
const hasResume = computed(() => resumeCount.value === null || resumeCount.value > 0)

function scrollToBottom(): void {
  msgListRef.value?.scrollToBottom()
}

async function selectConversation(id: string): Promise<void> {
  if (id === session.activeId.value) return
  session.activeId.value = id
  await stream.loadConversationDetail(id, scrollToBottom)
}

async function loadResumeCount(): Promise<void> {
  try {
    const data = await resumeApi.page({ page: 1, pageSize: 1 })
    resumeCount.value = data.total
  } catch {
    resumeCount.value = null
  }
}

/**
 * 零简历新用户首次进入：没手动选过模式时默认进「求职助手」。
 * 通用顾问只查知识库文档、不读简历和职位，新用户默认落进去只会被回「你还没有上传简历」。
 * 规则本身在 shouldEnableAgentForNewUser 里，有单测覆盖。
 */
function applyNewUserDefaultMode(): void {
  if (shouldEnableAgentForNewUser(resumeCount.value, hasStoredAgentPreference())) {
    stream.enableAgent.value = true
  }
}

async function handleSend(): Promise<void> {
  if (stream.sending.value || creating.value) return
  const text = stream.input.value.trim()
  if (!text) return

  creating.value = true
  try {
    // 没有会话也能直接发：先静默建一个（标题取首句），再走原来的流式发送
    let id = session.activeId.value
    if (!id) {
      id = await session.quickCreate(text)
      if (!id) return
    }
    await stream.onSend(
      id,
      session.activeConv.value?.knowledgeBaseId,
      scrollToBottom,
      session.loadConversations,
    )
  } finally {
    creating.value = false
  }
}

function handleStarterPrompt(prompt: string): void {
  stream.onUseAgentStarter(prompt, () => {
    void handleSend()
  })
}

async function handleCreateConversation(formData: { knowledgeBaseId: string; title: string }): Promise<void> {
  await session.onCreateConversation(formData, async (newId) => {
    await selectConversation(newId)
    if (route.query.kb || route.query.agent) {
      await router.replace({ name: 'chat' })
    }
  })
}

function syncAgentQuery(): void {
  if (route.query.agent === '1') {
    stream.enableAgent.value = true
  }
}

watch(
  () => route.query.agent,
  () => {
    syncAgentQuery()
  },
)

watch(
  () => route.query.kb,
  (kb) => {
    if (kb && !session.activeId.value) {
      void session.openNew(typeof kb === 'string' ? kb : '', stream.enableAgent.value)
    }
  },
)

onMounted(async () => {
  syncAgentQuery()
  void stream.loadPromptOptions()
  await Promise.all([session.loadConversations(), loadResumeCount()])
  applyNewUserDefaultMode()

  const first = session.conversations.value[0]
  if (first) {
    await selectConversation(first.conversationId)
  } else if (route.query.kb) {
    // 只有从知识库带参进入时才弹「新建对话」让用户确认知识库；
    // 普通进入（含 /chat?agent=1）直接进入可输入的欢迎态，首次发送自动建会话。
    const kb = typeof route.query.kb === 'string' ? route.query.kb : ''
    void session.openNew(kb, stream.enableAgent.value)
  }
})

onUnmounted(() => {
  stream.abort()
})

const busy = computed(() => stream.sending.value || creating.value)
const canSend = computed(() => stream.canSend())
</script>

<template>
  <div class="chat">
    <!-- 左侧会话抽屉/列表 -->
    <ChatSidebar
      :conversations="session.conversations.value"
      :active-id="session.activeId.value"
      :loading="session.convLoading.value"
      @select="selectConversation"
      @new="session.openNew('', stream.enableAgent.value)"
      @remove="(c) => session.onRemoveConversation(c, () => (stream.messages.value = []))"
    />

    <!-- 右侧消息主区域：没有会话也直接渲染欢迎态 + 输入框，首次发送自动建会话 -->
    <section class="main">
      <ChatMessageList
        ref="msgListRef"
        :messages="stream.messages.value"
        :loading="stream.loadingDetail.value"
        :sending="busy"
        :enable-agent="stream.enableAgent.value"
        :streaming-text="stream.streamingText.value"
        :streaming-sources="stream.streamingSources.value"
        :streaming-tool-trace="stream.streamingToolTrace.value"
        :has-knowledge-base="!!session.activeConv.value?.knowledgeBaseId"
        :has-resume="hasResume"
        @open-source="stream.openSource"
        @feedback="stream.onFeedback"
        @use-starter="handleStarterPrompt"
      />

      <ChatComposer
        v-model="stream.input.value"
        v-model:enable-agent="stream.enableAgent.value"
        v-model:enable-thinking="stream.enableThinking.value"
        v-model:selected-prompt-id="stream.selectedPromptId.value"
        :sending="busy"
        :prompt-options="stream.promptOptions.value"
        :can-send="canSend"
        :has-resume="hasResume"
        @send="handleSend"
        @stop="stream.onStop"
      />
    </section>

    <!-- 原文切片抽屉弹窗 -->
    <ChatSourceDialog
      v-model="stream.chunkVisible.value"
      :loading="stream.chunkLoading.value"
      :chunk="stream.chunk.value"
    />

    <!-- 新建对话弹窗（选了知识库才需要，普通开聊不再强制弹它） -->
    <ChatNewDialog
      v-model="session.newVisible.value"
      :saving="session.newSaving.value"
      :kbs="session.kbs.value"
      :initial-knowledge-base-id="session.newForm.knowledgeBaseId"
      :initial-title="session.newForm.title"
      @submit="handleCreateConversation"
    />
  </div>
</template>

<style scoped>
.chat {
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: var(--mf-space-5);
  height: calc(100vh - var(--mf-bar-height, 60px) - var(--mf-space-6) * 2);
  height: calc(100dvh - var(--mf-bar-height, 60px) - var(--mf-space-6) * 2);
  max-width: 1240px;
  margin: 0 auto;
}

@media (width <= 800px) {
  .chat {
    grid-template-columns: 1fr;
    height: auto;
  }
}

.main {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-4);
  min-height: 0;
}
</style>
