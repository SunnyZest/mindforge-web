<script setup lang="ts">
import { MagicStick, Opportunity, Promotion, VideoPause } from '@element-plus/icons-vue'

import type { PromptOptionVO } from '@mindforge/shared'

defineProps<{
  modelValue: string
  sending: boolean
  enableAgent: boolean
  enableThinking: boolean
  promptOptions: PromptOptionVO[]
  selectedPromptId: string
  canSend: boolean
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', val: string): void
  (e: 'update:enableAgent', val: boolean): void
  (e: 'update:enableThinking', val: boolean): void
  (e: 'update:selectedPromptId', val: string): void
  (e: 'send'): void
  (e: 'stop'): void
}>()

function onKeydown(e: Event | KeyboardEvent): void {
  if ('key' in e && e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    emit('send')
  }
}
</script>

<template>
  <div class="composer">
    <el-input
      :model-value="modelValue"
      type="textarea"
      :rows="3"
      :disabled="sending"
      :placeholder="
        enableAgent
          ? '试试问：帮我看一下最近投了哪些岗位，针对字节跳动出一道高频面试题…（Enter 发送）'
          : '问点什么…（Enter 发送，Shift+Enter 换行）'
      "
      @update:model-value="emit('update:modelValue', $event)"
      @keydown="onKeydown"
    />

    <div class="composer__foot">
      <div class="composer__left">
        <!-- 求职助手模式开关 -->
        <button
          type="button"
          class="agent-toggle"
          :class="{ 'agent-toggle--on': enableAgent }"
          :disabled="sending"
          title="开启后 AI 会自动理解你的问题，并调用投递看板、简历、错题本、知识库等工具来回答"
          @click="emit('update:enableAgent', !enableAgent)"
        >
          <el-icon><MagicStick /></el-icon>
          <span>求职助手</span>
          <span class="agent-toggle__dot" />
        </button>

        <!-- 深度思考开关 -->
        <button
          type="button"
          class="agent-toggle"
          :class="{ 'agent-toggle--on': enableThinking }"
          :disabled="sending"
          title="开启后模型会先推理再回答，更慢、消耗更多 token，适合复杂问题"
          @click="emit('update:enableThinking', !enableThinking)"
        >
          <el-icon><Opportunity /></el-icon>
          <span>深度思考</span>
          <span class="agent-toggle__dot" />
        </button>

        <div v-if="promptOptions.length && !enableAgent" class="composer__style">
          <span class="style-label">风格</span>
          <el-select
            :model-value="selectedPromptId"
            size="small"
            :disabled="sending"
            placeholder="默认风格"
            class="style-select"
            @update:model-value="emit('update:selectedPromptId', $event)"
          >
            <el-option
              v-for="opt in promptOptions"
              :key="opt.id"
              :label="opt.label"
              :value="opt.id"
            >
              <div class="style-opt">
                <span class="style-opt__label">{{ opt.label }}</span>
                <span v-if="opt.description" class="style-opt__desc">{{ opt.description }}</span>
              </div>
            </el-option>
          </el-select>
        </div>
        <span v-else-if="enableAgent" class="composer__hint">
          基于看板、简历、错题本回答{{ enableThinking ? ' · 深度思考' : '' }}
        </span>
        <span v-else-if="enableThinking" class="composer__hint">
          深度思考已开启，回答会更慢但更深入
        </span>
        <span v-else class="composer__hint">优先参考你的资料</span>
      </div>

      <div class="composer__right">
        <el-button v-if="sending" :icon="VideoPause" @click="emit('stop')">停止</el-button>
        <el-button type="primary" :icon="Promotion" :disabled="!canSend" @click="emit('send')">
          发送
        </el-button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.composer {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: var(--mf-space-3);
  padding: var(--mf-space-4);
  background-color: var(--mf-glass-card);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-xl);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.03);
}

.composer__foot {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-3);
  align-items: center;
  justify-content: space-between;
}

.composer__left {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: var(--mf-space-3);
  align-items: center;
  min-width: 0;
}

.composer__right {
  display: flex;
  flex: none;
  gap: var(--mf-space-2);
  align-items: center;
}

.agent-toggle {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  height: 28px;
  padding: 0 12px;
  font-size: var(--mf-font-xs);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-secondary);
  cursor: pointer;
  background-color: var(--mf-bg-subtle);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-pill);
  transition:
    background-color var(--mf-duration-fast) var(--mf-ease-out),
    border-color var(--mf-duration-fast) var(--mf-ease-out),
    color var(--mf-duration-fast) var(--mf-ease-out);
}

.agent-toggle:hover:not(:disabled) {
  background-color: var(--mf-glass-tint-strong);
  color: var(--mf-text-primary);
}

.agent-toggle--on {
  color: var(--mf-primary-text);
  background-color: var(--mf-primary-subtle);
  border-color: var(--mf-primary);
}

.agent-toggle__dot {
  width: 6px;
  height: 6px;
  background-color: currentColor;
  border-radius: 50%;
}

.composer__style {
  display: flex;
  gap: 6px;
  align-items: center;
}

.style-label {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.style-select {
  width: 140px;
}

.style-opt {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 2px 0;
}

.style-opt__label {
  font-size: var(--mf-font-sm);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-primary);
}

.style-opt__desc {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.composer__hint {
  margin-right: auto;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}
</style>
