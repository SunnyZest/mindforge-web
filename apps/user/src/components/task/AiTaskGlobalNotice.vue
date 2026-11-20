<script setup lang="ts">
import { Check, CircleClose, Close, Right } from '@element-plus/icons-vue'
import { watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAiTaskStore } from '@/stores/aiTask'

const router = useRouter()
const store = useAiTaskStore()

let autoDismissTimer: ReturnType<typeof setTimeout> | null = null

watch(
  () => store.activeNotification,
  (task) => {
    if (autoDismissTimer) {
      clearTimeout(autoDismissTimer)
      autoDismissTimer = null
    }
    if (task) {
      autoDismissTimer = setTimeout(() => {
        store.dismissNotification()
      }, 10000)
    }
  },
  { immediate: true },
)

function handleView(): void {
  const task = store.activeNotification
  if (task?.targetRoute) {
    void router.push(task.targetRoute)
  }
  store.dismissNotification()
}
</script>

<template>
  <transition name="notice-slide">
    <div
      v-if="store.activeNotification"
      class="global-notice mf-glass-card-interactive"
      :class="{
        'global-notice--success': store.activeNotification.status === 'success',
        'global-notice--failed': store.activeNotification.status === 'failed',
      }"
    >
      <div class="notice-icon-box">
        <el-icon v-if="store.activeNotification.status === 'success'" class="icon-success">
          <Check />
        </el-icon>
        <el-icon v-else class="icon-failed">
          <CircleClose />
        </el-icon>
      </div>

      <div class="notice-body">
        <div class="notice-title">
          {{ store.activeNotification.status === 'success' ? 'AI 任务已完成' : 'AI 任务执行失败' }}
        </div>
        <div class="notice-desc">
          <span class="desc-task-title">{{ store.activeNotification.title }}</span>
          <span v-if="store.activeNotification.status === 'success'" class="desc-time">
            · 用时 {{ store.activeNotification.elapsed }}s
          </span>
          <span v-else class="desc-error">
            · {{ store.activeNotification.error || '执行异常' }}
          </span>
        </div>
      </div>

      <div class="notice-actions">
        <button
          v-if="store.activeNotification.targetRoute"
          type="button"
          class="view-btn"
          @click="handleView"
        >
          <span>立即查看</span>
          <el-icon><Right /></el-icon>
        </button>
        <button
          type="button"
          class="close-btn"
          title="关闭提醒"
          @click="store.dismissNotification"
        >
          <el-icon><Close /></el-icon>
        </button>
      </div>
    </div>
  </transition>
</template>

<style scoped>
.global-notice {
  position: fixed;
  top: 72px;
  right: 24px;
  z-index: 2100;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  min-width: 320px;
  max-width: 440px;
  border-radius: var(--mf-radius-lg);
  border: 1px solid var(--mf-glass-border-soft);
  background: color-mix(in srgb, var(--mf-glass-card) 94%, var(--mf-primary) 6%);
  box-shadow: 0 10px 30px rgb(0 0 0 / 16%);
  backdrop-filter: blur(16px);
}

.global-notice--success {
  border-left: 4px solid var(--mf-success);
}

.global-notice--failed {
  border-left: 4px solid var(--mf-danger);
}

.notice-icon-box {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  flex-shrink: 0;
  background: var(--mf-bg-subtle);
}

.icon-success {
  color: var(--mf-success);
  font-size: 16px;
}

.icon-failed {
  color: var(--mf-danger);
  font-size: 16px;
}

.notice-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  min-width: 0;
}

.notice-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--mf-text-primary);
}

.notice-desc {
  font-size: 11.5px;
  color: var(--mf-text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.desc-task-title {
  font-weight: 500;
}

.desc-time {
  color: var(--mf-success-text);
  font-family: var(--mf-font-mono, ui-monospace, monospace);
}

.desc-error {
  color: var(--mf-danger);
}

.notice-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.view-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  font-size: 11.5px;
  font-weight: 500;
  color: #fff;
  background: var(--mf-primary);
  border: none;
  border-radius: var(--mf-radius-pill);
  cursor: pointer;
  transition: opacity var(--mf-duration-fast) var(--mf-ease-out);
}

.view-btn:hover {
  opacity: 0.9;
}

.close-btn {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border: none;
  background: none;
  color: var(--mf-text-tertiary);
  cursor: pointer;
  border-radius: 4px;
}

.close-btn:hover {
  color: var(--mf-text-primary);
  background: var(--mf-bg-subtle);
}

/* 动效 */
.notice-slide-enter-active,
.notice-slide-leave-active {
  transition: all var(--mf-duration-normal) var(--mf-ease-spring);
}

.notice-slide-enter-from,
.notice-slide-leave-to {
  opacity: 0;
  transform: translateY(-20px) scale(0.96);
}
</style>
