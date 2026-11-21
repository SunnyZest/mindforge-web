<script setup lang="ts">
import {
  Check,
  CircleClose,
  Clock,
  Delete,
  Loading,
  Right,
} from '@element-plus/icons-vue'
import { useRouter } from 'vue-router'
import { useAiTaskStore, type AiTaskItem } from '@/stores/aiTask'

const router = useRouter()
const store = useAiTaskStore()

function navigateToTask(task: AiTaskItem): void {
  if (task.targetRoute) {
    void router.push(task.targetRoute)
  }
}
</script>

<template>
  <div v-if="store.hasRunningTasks || store.recentCompletedTasks.length" class="capsule-container">
    <el-popover
      placement="bottom-end"
      :width="360"
      trigger="click"
      popper-class="ai-task-popover"
    >
      <template #reference>
        <button
          type="button"
          class="task-capsule mf-glass--chip"
          :class="{
            'task-capsule--running': store.hasRunningTasks,
            'task-capsule--done': !store.hasRunningTasks && store.recentCompletedTasks.length > 0,
          }"
        >
          <template v-if="store.hasRunningTasks">
            <el-icon class="capsule-spin"><Loading /></el-icon>
            <span class="capsule-text">
              {{ store.runningTasks.length }} 个 AI 任务进行中 · {{ store.maxRunningElapsed }}s
            </span>
          </template>
          <template v-else>
            <el-icon class="capsule-done-icon"><Check /></el-icon>
            <span class="capsule-text">
              {{ store.recentCompletedTasks.length }} 项 AI 任务就绪
            </span>
          </template>
        </button>
      </template>

      <!-- 弹层内容：进行中与最近任务列表 -->
      <div class="task-panel">
        <header class="panel-head">
          <div class="panel-head__title">
            <el-icon><Clock /></el-icon>
            <span>AI 任务中心</span>
          </div>
          <button
            v-if="store.recentCompletedTasks.length"
            type="button"
            class="clear-btn"
            title="清空已完成记录"
            @click="store.clearCompleted"
          >
            <el-icon><Delete /></el-icon>
            <span>清空完成记录</span>
          </button>
        </header>

        <!-- 1. 进行中列表 -->
        <div v-if="store.runningTasks.length" class="panel-sec">
          <div class="sec-label">进行中 ({{ store.runningTasks.length }})</div>
          <ul class="task-list">
            <li
              v-for="t in store.runningTasks"
              :key="t.id"
              class="task-card task-card--running"
              @click="navigateToTask(t)"
            >
              <div class="card-left">
                <el-icon class="card-spin"><Loading /></el-icon>
                <div class="card-info">
                  <span class="card-title">{{ t.title }}</span>
                  <span class="card-meta">已运行 {{ t.elapsed }} 秒 · 后台执行中</span>
                </div>
              </div>
              <div class="card-actions">
                <el-button v-if="t.targetRoute" size="small" text type="primary">
                  查看
                  <el-icon><Right /></el-icon>
                </el-button>
                <el-button size="small" text type="danger" title="终止并移除此任务" @click.stop="store.clearTask(t.key)">
                  取消
                </el-button>
              </div>
            </li>
          </ul>
        </div>

        <!-- 2. 最近已完成 -->
        <div v-if="store.recentCompletedTasks.length" class="panel-sec">
          <div class="sec-label">最近完成 ({{ store.recentCompletedTasks.length }})</div>
          <ul class="task-list">
            <li
              v-for="t in store.recentCompletedTasks"
              :key="t.id"
              class="task-card"
              :class="{
                'task-card--success': t.status === 'success',
                'task-card--failed': t.status === 'failed',
              }"
              @click="navigateToTask(t)"
            >
              <div class="card-left">
                <el-icon v-if="t.status === 'success'" class="card-status-icon card-status-icon--ok">
                  <Check />
                </el-icon>
                <el-icon v-else class="card-status-icon card-status-icon--fail">
                  <CircleClose />
                </el-icon>
                <div class="card-info">
                  <span class="card-title">{{ t.title }}</span>
                  <span class="card-meta">
                    {{ t.status === 'success' ? `用时 ${t.elapsed} 秒` : t.error || '执行失败' }}
                  </span>
                </div>
              </div>
              <el-button v-if="t.targetRoute" size="small" text type="primary">
                前往结果
                <el-icon><Right /></el-icon>
              </el-button>
            </li>
          </ul>
        </div>
      </div>
    </el-popover>
  </div>
</template>

<style scoped>
.capsule-container {
  display: inline-flex;
  align-items: center;
}

.task-capsule {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  font-size: 11.5px;
  font-weight: 500;
  border-radius: var(--mf-radius-pill);
  border: 1px solid var(--mf-glass-border-soft);
  cursor: pointer;
  background: var(--mf-glass-card);
  transition: all var(--mf-duration-fast) var(--mf-ease-out);
}

.task-capsule--running {
  background: color-mix(in srgb, var(--mf-primary) 12%, var(--mf-glass-card));
  border-color: color-mix(in srgb, var(--mf-primary) 40%, transparent);
  color: var(--mf-primary-text);
  box-shadow: 0 0 10px color-mix(in srgb, var(--mf-primary) 20%, transparent);
}

.task-capsule--done {
  background: color-mix(in srgb, var(--mf-success) 12%, var(--mf-glass-card));
  border-color: color-mix(in srgb, var(--mf-success) 35%, transparent);
  color: var(--mf-success-text);
}

.capsule-spin {
  font-size: 13px;
  animation: spin 1s linear infinite;
  color: var(--mf-primary);
}

.capsule-done-icon {
  font-size: 13px;
  color: var(--mf-success);
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.capsule-text {
  font-family: var(--mf-font-mono, ui-monospace, monospace);
  font-size: 11.5px;
  white-space: nowrap;
}

/* 弹出框内容 */
.task-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 420px;
  overflow-y: auto;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--mf-glass-border-soft);
}

.panel-head__title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  color: var(--mf-text-primary);
}

.clear-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--mf-text-tertiary);
  background: none;
  border: none;
  cursor: pointer;
  padding: 2px 4px;
  border-radius: 4px;
}

.clear-btn:hover {
  color: var(--mf-danger);
  background: var(--mf-bg-subtle);
}

.panel-sec {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.sec-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--mf-text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.task-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.task-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 10px;
  border-radius: var(--mf-radius-md);
  border: 1px solid var(--mf-glass-border-soft);
  background: var(--mf-bg-subtle);
  cursor: pointer;
  transition: all var(--mf-duration-fast) var(--mf-ease-out);
}

.task-card:hover {
  background: var(--mf-bg-surface);
  border-color: var(--mf-primary);
  transform: translateX(2px);
}

.card-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
}

.card-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
}

.card-title {
  font-size: 12px;
  font-weight: 500;
  color: var(--mf-text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-meta {
  font-size: 11px;
  color: var(--mf-text-tertiary);
  font-family: var(--mf-font-mono, ui-monospace, monospace);
}

.card-spin {
  font-size: 14px;
  animation: spin 1s linear infinite;
  color: var(--mf-primary);
  flex-shrink: 0;
}

.card-status-icon {
  font-size: 14px;
  flex-shrink: 0;
}

.card-status-icon--ok {
  color: var(--mf-success);
}

.card-status-icon--fail {
  color: var(--mf-danger);
}
</style>
