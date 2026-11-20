<script setup lang="ts">
import {
  ArrowDown,
  Check,
  Cpu,
  MagicStick,
} from '@element-plus/icons-vue'

defineProps<{
  title: string
  sub: string
  running: boolean
  hasCompleted: boolean
  elapsed: number
  finalDuration: number
}>()

const emit = defineEmits<{
  toggleCollapse: []
}>()
</script>

<template>
  <header class="cot-head">
    <div class="cot-head__left">
      <div class="cot-badge-pulse" :class="{ 'cot-badge-pulse--done': !running && hasCompleted }">
        <el-icon class="pulse-icon">
          <MagicStick v-if="running" />
          <Check v-else />
        </el-icon>
      </div>
      <div class="cot-head__title-group">
        <div class="title-row">
          <h4 class="cot-title">{{ title }}</h4>
          <span v-if="running" class="status-pill status-pill--thinking">
            <span class="dot-live" />
            思考推演中
          </span>
          <span v-else-if="hasCompleted" class="status-pill status-pill--done">
            已完成推理
          </span>
        </div>
        <p class="cot-sub">{{ sub }}</p>
      </div>
    </div>

    <div class="cot-head__right">
      <div class="timer-badge">
        <el-icon class="timer-icon"><Cpu /></el-icon>
        <span>{{ running ? `已思考 ${elapsed}s` : `用时 ${finalDuration}s` }}</span>
      </div>
      <button
        v-if="!running && hasCompleted"
        type="button"
        class="collapse-btn"
        title="折叠思考过程"
        @click="emit('toggleCollapse')"
      >
        <span>收起</span>
        <el-icon><ArrowDown /></el-icon>
      </button>
    </div>
  </header>
</template>

<style scoped>
.cot-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--mf-space-4);
  flex-wrap: wrap;
}

.cot-head__left {
  display: flex;
  gap: 14px;
  align-items: center;
  flex: 1;
  min-width: 260px;
}

.cot-badge-pulse {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: var(--mf-radius-md);
  background: linear-gradient(135deg, #af52de, #5856d6);
  color: #fff;
  font-size: 18px;
  box-shadow: 0 0 14px rgb(175 82 222 / 34%);
  animation: pulse-glow 2.5s infinite ease-in-out;
}

.cot-badge-pulse--done {
  background: linear-gradient(135deg, #34c759, #30b0c7);
  box-shadow: 0 0 12px rgb(52 199 89 / 32%);
  animation: none;
}

@keyframes pulse-glow {
  0%,
  100% {
    transform: scale(1);
    box-shadow: 0 0 12px rgb(175 82 222 / 26%);
  }
  50% {
    transform: scale(1.04);
    box-shadow: 0 0 20px rgb(175 82 222 / 52%);
  }
}

.cot-head__title-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.title-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.cot-title {
  margin: 0;
  font-size: var(--mf-font-md);
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--mf-text-primary);
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 10px;
  font-size: 11px;
  font-weight: 500;
  border-radius: var(--mf-radius-pill);
}

.status-pill--thinking {
  color: #8b5cf6;
  background: rgb(139 92 246 / 12%);
  border: 1px solid rgb(139 92 246 / 24%);
}

.status-pill--done {
  color: var(--mf-success-text);
  background: var(--mf-success-subtle);
}

.dot-live {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #8b5cf6;
  box-shadow: 0 0 8px #8b5cf6;
  animation: blink 1.2s infinite ease-in-out;
}

@keyframes blink {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.3;
  }
}

.cot-sub {
  margin: 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.cot-head__right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.timer-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  font-size: 12px;
  font-weight: 600;
  font-family: var(--mf-font-mono, ui-monospace, monospace);
  color: var(--mf-primary-text);
  background: var(--mf-glass-tint-strong);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-pill);
}

.collapse-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  font-size: 11px;
  color: var(--mf-text-secondary);
  background: transparent;
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-pill);
  cursor: pointer;
  transition: all var(--mf-duration-fast) var(--mf-ease-out);
}

.collapse-btn:hover {
  background: var(--mf-glass-tint);
  color: var(--mf-text-primary);
}

@media (prefers-reduced-motion: reduce) {
  .cot-badge-pulse,
  .dot-live {
    animation: none;
  }
}
</style>
