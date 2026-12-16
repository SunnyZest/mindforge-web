<script setup lang="ts">
import { ChatDotRound, Plus } from '@element-plus/icons-vue'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import {
  ChatComposer,
  ChatMessageList,
  ChatNewDialog,
  ChatSidebar,
  ChatSourceDialog,
  useChatSession,
  useStreamChat,
} from '@/features/chat'

const route = useRoute()
const router = useRouter()

const session = useChatSession()
const stream = useStreamChat()

const msgListRef = ref<InstanceType<typeof ChatMessageList>>()

function scrollToBottom(): void {
  msgListRef.value?.scrollToBottom()
}

async function selectConversation(id: string): Promise<void> {
  if (id === session.activeId.value) return
  session.activeId.value = id
  await stream.loadConversationDetail(id, scrollToBottom)
}

async function handleSend(): Promise<void> {
  await stream.onSend(
    session.activeId.value,
    session.activeConv.value?.knowledgeBaseId,
    scrollToBottom,
    session.loadConversations,
  )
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
  await session.loadConversations()

  const first = session.conversations.value[0]
  if (first) {
    await selectConversation(first.conversationId)
  } else if (route.query.kb || route.query.agent === '1') {
    const kb = typeof route.query.kb === 'string' ? route.query.kb : ''
    void session.openNew(kb, stream.enableAgent.value)
  }
})

onUnmounted(() => {
  stream.abort()
})

const canSend = computed(() => stream.canSend(session.activeId.value))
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

    <!-- 右侧消息主区域 -->
    <section class="main">
      <template v-if="session.activeId.value">
        <ChatMessageList
          ref="msgListRef"
          :messages="stream.messages.value"
          :loading="stream.loadingDetail.value"
          :sending="stream.sending.value"
          :enable-agent="stream.enableAgent.value"
          :streaming-text="stream.streamingText.value"
          :streaming-sources="stream.streamingSources.value"
          :streaming-tool-trace="stream.streamingToolTrace.value"
          :has-knowledge-base="!!session.activeConv.value?.knowledgeBaseId"
          @open-source="stream.openSource"
          @feedback="stream.onFeedback"
          @use-starter="handleStarterPrompt"
        />

        <ChatComposer
          v-model="stream.input.value"
          v-model:enable-agent="stream.enableAgent.value"
          v-model:enable-thinking="stream.enableThinking.value"
          v-model:selected-prompt-id="stream.selectedPromptId.value"
          :sending="stream.sending.value"
          :prompt-options="stream.promptOptions.value"
          :can-send="canSend"
          @send="handleSend"
          @stop="stream.onStop"
        />
      </template>

      <!-- 没选会话空态 -->
      <div v-else class="blank">
        <el-icon class="blank__icon"><ChatDotRound /></el-icon>
        <p class="blank__text">左边选一个对话，或者新建一个</p>
        <el-button
          type="primary"
          :icon="Plus"
          @click="session.openNew('', stream.enableAgent.value)"
        >
          新建对话
        </el-button>
      </div>
    </section>

    <!-- 原文切片抽屉弹窗 -->
    <ChatSourceDialog
      v-model="stream.chunkVisible.value"
      :loading="stream.chunkLoading.value"
      :chunk="stream.chunk.value"
    />

    <!-- 新建对话弹窗 -->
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

.blank {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--mf-space-3);
  align-items: center;
  justify-content: center;
  background-color: var(--mf-glass-card);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-xl);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.03);
}

.blank__icon {
  font-size: 40px;
  color: var(--mf-text-tertiary);
}

.blank__text {
  margin: 0;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-tertiary);
}
</style>
