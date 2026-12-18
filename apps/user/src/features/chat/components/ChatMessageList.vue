<script setup lang="ts">
import {
  CircleCheck,
  CircleClose,
  Document,
  Loading,
  MagicStick,
} from '@element-plus/icons-vue'
import { nextTick, ref } from 'vue'

import type { ChatToolTraceItem, MessageVO, SourceVO } from '@mindforge/shared'

import AgentToolTraceCard from '@/features/chat/components/AgentToolTraceCard.vue'
import { renderMarkdown } from '@/utils/markdown'
import type { ChatMessageItem } from '../types/chat.types'

const AGENT_STARTER_PROMPTS = [
  '帮我看一下我最近投了哪些岗位，并针对其中一个岗位出一道高频面试题',
  '复盘一下我最近的面试错题薄弱项，给我制定一份本周复习冲刺计划',
  '对比我的简历和最近投递的岗位，指出最需要突击补齐的技术短板',
]

defineProps<{
  messages: ChatMessageItem[]
  loading: boolean
  sending: boolean
  enableAgent: boolean
  streamingText: string
  streamingSources: SourceVO[]
  streamingToolTrace: ChatToolTraceItem[]
  hasKnowledgeBase?: boolean
}>()

const emit = defineEmits<{
  (e: 'open-source', s: SourceVO): void
  (e: 'feedback', m: MessageVO, rating: 'UP' | 'DOWN'): void
  (e: 'use-starter', prompt: string): void
}>()

const listRef = ref<HTMLElement>()

async function scrollToBottom(): Promise<void> {
  await nextTick()
  listRef.value?.scrollTo({ top: listRef.value.scrollHeight, behavior: 'smooth' })
}

defineExpose({ scrollToBottom })

/**
 * 只有真正落库的助手消息才能打分。
 * `partial-` / `err-` 是前端本地生成的临时气泡（流式中断、生成失败），
 * 它们在数据库里没有对应记录，打分必然失败。
 */
function canFeedback(m: MessageVO): boolean {
  return m.role === 'ASSISTANT'
    && !m.messageId.startsWith('partial-')
    && !m.messageId.startsWith('err-')
}
</script>

<template>
  <div ref="listRef" v-loading="loading" class="msgs">
    <div
      v-for="m in messages"
      :key="m.messageId"
      class="msg mf-bubble-in"
      :class="`msg--${m.role.toLowerCase()}`"
    >
      <div class="msg__bubble">
        <!-- 求职助手查询轨迹 -->
        <AgentToolTraceCard
          v-if="m.role === 'ASSISTANT' && m.toolTrace?.length"
          :items="m.toolTrace"
        />

        <!-- 助手消息支持 Markdown 渲染，用户消息为纯文本 -->
        <div
          v-if="m.role === 'ASSISTANT'"
          class="msg__text md"
          v-html="renderMarkdown(m.content)"
        />
        <p v-else class="msg__text">{{ m.content }}</p>

        <!-- 引用溯源 -->
        <div v-if="m.sources?.length" class="srcs">
          <span class="srcs__label">参考了 {{ m.sources?.length ?? 0 }} 处</span>
          <button
            v-for="(s, i) in m.sources ?? []"
            :key="s.chunkId"
            type="button"
            class="src"
            :title="`查看原文：${s.documentName ?? '文档'}`"
            @click="emit('open-source', s)"
          >
            <el-icon><Document /></el-icon>
            {{ i + 1 }}. {{ s.documentName ?? '文档' }}
            <span v-if="s.pageNo" class="src__page">p{{ s.pageNo }}</span>
          </button>
        </div>

        <!-- 助手消息反馈按钮 -->
        <div v-if="canFeedback(m)" class="fb">
          <button type="button" class="fb__btn" @click="emit('feedback', m, 'UP')">
            <el-icon><CircleCheck /></el-icon>有用
          </button>
          <button type="button" class="fb__btn" @click="emit('feedback', m, 'DOWN')">
            <el-icon><CircleClose /></el-icon>不准
          </button>
        </div>
      </div>
    </div>

    <!-- 流式生成中 -->
    <div v-if="sending" class="msg msg--assistant">
      <div class="msg__bubble">
        <AgentToolTraceCard
          v-if="streamingToolTrace.length"
          :items="streamingToolTrace"
          streaming
        />

        <p v-if="!streamingText" class="msg__thinking">
          <el-icon class="is-loading"><Loading /></el-icon>
          <template v-if="enableAgent">
            {{
              streamingToolTrace.length
                ? '助手正在整理查询结果并生成回答…'
                : '求职助手正在理解你的问题…'
            }}
          </template>
          <template v-else>
            {{
              hasKnowledgeBase
                ? '正在同时查找你的资料和官方智库…'
                : '正在思考回答…'
            }}
          </template>
        </p>
        <template v-else>
          <div class="msg__text md">
            <span v-html="renderMarkdown(streamingText)" /><span class="caret" />
          </div>
          <div v-if="streamingSources.length" class="srcs">
            <span class="srcs__label">参考了 {{ streamingSources.length }} 处</span>
            <button
              v-for="(s, i) in streamingSources"
              :key="s.chunkId"
              type="button"
              class="src"
              @click="emit('open-source', s)"
            >
              <el-icon><Document /></el-icon>
              {{ i + 1 }}. {{ s.documentName ?? '文档' }}
            </button>
          </div>
        </template>
      </div>
    </div>

    <!-- 会话内无消息时空态展示 -->
    <div v-if="!loading && !messages.length && !sending" class="chat-empty">
      <el-empty
        :image-size="72"
        :description="
          enableAgent
            ? '求职助手已就绪 —— 会自动联动投递看板、简历、错题本和知识库来回答你的问题'
            : '问点什么吧 —— 优先基于知识库资料回答，未收录时由通用专业顾问为您解答'
        "
      />
      <div class="starter-list">
        <button
          v-for="prompt in AGENT_STARTER_PROMPTS"
          :key="prompt"
          type="button"
          class="starter-chip"
          @click="emit('use-starter', prompt)"
        >
          <el-icon class="starter-chip__icon"><MagicStick /></el-icon>
          <span>{{ prompt }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.msgs {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--mf-space-4);
  min-height: 120px;
  padding: var(--mf-space-5);
  overflow-y: auto;
  background-color: var(--mf-glass-card);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-xl);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.03);
}

.msg {
  display: flex;
}

.msg--user {
  justify-content: flex-end;
}

.msg__bubble {
  max-width: 80%;
  padding: var(--mf-space-3) var(--mf-space-4);
  border-radius: var(--mf-radius-lg);
}

.msg--user .msg__bubble {
  color: #fff;
  background-color: var(--mf-primary);
}

.msg--assistant .msg__bubble {
  background-color: var(--mf-bg-subtle);
}

.msg__text {
  margin: 0;
  font-size: var(--mf-font-sm);
  line-height: 1.8;
  overflow-wrap: anywhere;
}

.msg--user .msg__text {
  white-space: pre-wrap;
}

.md :deep(.md__p) {
  margin: 0 0 var(--mf-space-2);
}

.md :deep(.md__p:last-child) {
  margin-bottom: 0;
}

.md :deep(.md__h) {
  margin: var(--mf-space-3) 0 var(--mf-space-2);
  font-size: var(--mf-font-md);
  font-weight: var(--mf-weight-medium);
}

.md :deep(.md__ul),
.md :deep(.md__ol) {
  margin: 0 0 var(--mf-space-2);
  padding-left: 1.4em;
}

.md :deep(li) {
  margin-bottom: 2px;
}

.md :deep(.md__code) {
  padding: 1px 4px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.92em;
  background-color: var(--mf-glass-tint-strong);
  border-radius: 4px;
}

.msg__thinking {
  display: flex;
  gap: var(--mf-space-2);
  align-items: center;
  margin: 0;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-tertiary);
}

.caret {
  display: inline-block;
  width: 2px;
  height: 1em;
  margin-left: 2px;
  vertical-align: text-bottom;
  background-color: var(--mf-ai);
  animation: blink 1s step-end infinite;
}

@keyframes blink {
  50% {
    opacity: 0;
  }
}

.srcs {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-2);
  align-items: center;
  margin-top: var(--mf-space-3);
  padding-top: var(--mf-space-3);
  border-top: 1px dashed var(--mf-glass-border-soft);
}

.srcs__label {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.src {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  padding: 2px var(--mf-space-2);
  font-size: var(--mf-font-xs);
  color: var(--mf-ai-text);
  cursor: pointer;
  background-color: var(--mf-ai-subtle);
  border: none;
  border-radius: var(--mf-radius-pill);
  transition: filter var(--mf-duration-fast) var(--mf-ease-out);
}

.src:hover {
  filter: brightness(0.96);
}

.src__page {
  color: var(--mf-text-tertiary);
}

.fb {
  display: flex;
  gap: var(--mf-space-3);
  margin-top: var(--mf-space-3);
}

.fb__btn {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  padding: 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
  cursor: pointer;
  background: none;
  border: none;
}

.fb__btn:hover {
  color: var(--mf-primary-text);
}

.chat-empty {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
}

.chat-empty::before {
  width: 72px;
  height: 72px;
  margin-bottom: 12px;
  pointer-events: none;
  content: '';
  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--mf-ai) 18%, transparent) 0%,
    transparent 72%
  );
  border-radius: 50%;
}

.starter-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-width: 540px;
  width: 100%;
  margin-top: 20px;
}

.starter-chip {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
  font-size: 13px;
  color: var(--mf-text-secondary);
  background-color: var(--mf-glass-tint);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-lg);
  cursor: pointer;
  text-align: left;
  transition: all var(--mf-duration-fast) var(--mf-ease-out);
}

.starter-chip:hover {
  background-color: var(--mf-ai-subtle);
  border-color: var(--mf-ai);
  color: var(--mf-ai-text);
  transform: translateX(3px);
}

.starter-chip__icon {
  font-size: 15px;
  color: var(--mf-ai);
  flex-shrink: 0;
}
</style>
