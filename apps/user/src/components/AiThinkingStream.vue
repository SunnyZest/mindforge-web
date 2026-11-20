<script setup lang="ts">
import {
  ArrowDown,
  Check,
  Cpu,
  Loading,
  MagicStick,
} from '@element-plus/icons-vue'
import { toRefs } from 'vue'

import {
  useThinkingStreamParser,
  type StageGroupView,
  type ThinkingMode,
  type ThinkingStage,
} from '@/composables/useThinkingStreamParser'
import ThinkingCollapsedBar from './thinking/ThinkingCollapsedBar.vue'
import ThinkingTimelineCard from './thinking/ThinkingTimelineCard.vue'

export type { StageGroupView, ThinkingMode, ThinkingStage }

const props = withDefaults(
  defineProps<{
    running: boolean
    elapsed: number
    mode?: ThinkingMode
    title?: string
    subTitle?: string
    customStages?: ThinkingStage[]
    /** 任务完成后是否默认折叠思考链 */
    defaultCollapsedAfterDone?: boolean
    /** 是否在完成后仍保留思考链展开查看入口 */
    showCompletedSummary?: boolean
  }>(),
  {
    mode: 'optimize',
    title: '',
    subTitle: '',
    customStages: undefined,
    defaultCollapsedAfterDone: true,
    showCompletedSummary: true,
  },
)

const {
  running,
  elapsed,
  mode,
  title,
  subTitle,
  customStages,
  defaultCollapsedAfterDone,
} = toRefs(props)

const {
  currentPreset,
  stages,
  currentStageIndex,
  visibleGroups,
  collapsed,
  hasCompleted,
  finalDuration,
  timelineBodyRef,
  toggleCollapse,
} = useThinkingStreamParser({
  running,
  elapsed,
  mode,
  title,
  subTitle,
  customStages,
  defaultCollapsedAfterDone,
})
</script>

<template>
  <div class="cot-wrapper">
    <!-- ---------- 1. 运行中 或 未折叠状态：完整展示思考链 ---------- -->
    <transition name="cot-expand">
      <div v-if="running || (!collapsed && hasCompleted)" class="cot-panel mf-glass-card">
        <!-- 思考链头部 -->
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
                <h4 class="cot-title">{{ currentPreset.title }}</h4>
                <span v-if="running" class="status-pill status-pill--thinking">
                  <span class="dot-live" />
                  思考推演中
                </span>
                <span v-else-if="hasCompleted" class="status-pill status-pill--done">
                  已完成推理
                </span>
              </div>
              <p class="cot-sub">{{ currentPreset.sub }}</p>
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
              @click="toggleCollapse"
            >
              <span>收起</span>
              <el-icon><ArrowDown /></el-icon>
            </button>
          </div>
        </header>

        <!-- 4 阶段顶部进度条 -->
        <div class="cot-stages-bar">
          <div
            v-for="(st, idx) in stages"
            :key="st.name"
            class="stage-node"
            :class="{
              'stage-node--done': idx < currentStageIndex || (!running && hasCompleted),
              'stage-node--active': running && idx === currentStageIndex,
              'stage-node--pending': running && idx > currentStageIndex,
            }"
          >
            <div class="node-indicator">
              <el-icon v-if="idx < currentStageIndex || (!running && hasCompleted)" class="node-icon">
                <Check />
              </el-icon>
              <el-icon v-else-if="running && idx === currentStageIndex" class="node-icon node-icon--spin">
                <Loading />
              </el-icon>
              <span v-else class="node-idx">{{ idx + 1 }}</span>
            </div>

            <div class="node-text">
              <span class="node-label">{{ st.label }}</span>
            </div>

            <div v-if="idx < stages.length - 1" class="stage-line" />
          </div>
        </div>

        <!-- 浅色液态玻璃 · 阶段分组思考时间轴（Claude / DeepSeek 风格） -->
        <ThinkingTimelineCard
          v-model:timeline-body-ref="timelineBodyRef"
          :running="running"
          :has-completed="hasCompleted"
          :visible-groups="visibleGroups"
        />

        <!-- 后台运行友好提示 -->
        <div v-if="running" class="cot-bg-hint">
          <span class="hint-dot" />
          <span>任务已在后台运行，可以先去浏览其他页面，完成后会通知你</span>
        </div>
      </div>
    </transition>

    <!-- ---------- 2. 任务已完成且已折叠态：小巧胶囊条 ---------- -->
    <transition name="cot-collapse">
      <ThinkingCollapsedBar
        v-if="!running && hasCompleted && collapsed && showCompletedSummary"
        :final-duration="finalDuration"
        :stages-count="stages.length"
        @expand="toggleCollapse"
      />
    </transition>
  </div>
</template>

<style scoped>
.cot-wrapper {
  width: 100%;
  margin: var(--mf-space-3) 0 var(--mf-space-5);
}

/* 完整卡片容器 */
.cot-panel {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-4);
  padding: 20px 24px;
  border-radius: var(--mf-radius-xl);
  border: 1px solid var(--mf-glass-border-soft);
  background: color-mix(in srgb, var(--mf-glass-card) 94%, var(--mf-primary) 6%);
  box-shadow: 0 8px 28px rgb(0 0 0 / 8%);
  backdrop-filter: blur(12px);
  position: relative;
  overflow: hidden;
}

/* 顶部细流光线 */
.cot-panel::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, #007aff, #af52de, #34c759);
  opacity: 0.75;
}

/* 头部 */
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

/* 4 阶段顶部步骤条 */
.cot-stages-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: var(--mf-glass-tint);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-lg);
  gap: 12px;
  overflow-x: auto;
}

.stage-node {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  position: relative;
  min-width: 140px;
}

.node-indicator {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  font-size: 12px;
  font-weight: 700;
  flex: none;
  background: var(--mf-bg-subtle);
  color: var(--mf-text-tertiary);
  border: 1px solid var(--mf-glass-border-soft);
  transition: all var(--mf-duration-normal) var(--mf-ease-spring);
}

.stage-node--done .node-indicator {
  background: var(--mf-success);
  color: #fff;
  border-color: var(--mf-success);
}

.stage-node--active .node-indicator {
  background: #8b5cf6;
  color: #fff;
  border-color: #8b5cf6;
  box-shadow: 0 0 10px rgb(139 92 246 / 45%);
}

.node-icon--spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.node-text {
  font-size: 12px;
  font-weight: 500;
  color: var(--mf-text-tertiary);
  white-space: nowrap;
}

.stage-node--done .node-text {
  color: var(--mf-text-secondary);
}

.stage-node--active .node-text {
  color: var(--mf-text-primary);
  font-weight: 600;
}

.stage-line {
  flex: 1;
  height: 2px;
  background: var(--mf-glass-border-soft);
  margin: 0 8px;
  transition: background var(--mf-duration-normal) var(--mf-ease-out);
}

.stage-node--done .stage-line {
  background: var(--mf-success);
}

/* 后台运行温和提示 */
.cot-bg-hint {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-radius: var(--mf-radius-md);
  background: color-mix(in srgb, var(--mf-primary-subtle) 40%, transparent);
  border: 1px dashed color-mix(in srgb, var(--mf-primary) 30%, transparent);
  font-size: 11.5px;
  color: var(--mf-text-secondary);
}

.hint-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #8b5cf6;
  box-shadow: 0 0 6px #8b5cf6;
  animation: blink 1.2s infinite ease-in-out;
}

/* 动效 */
.cot-expand-enter-active,
.cot-expand-leave-active,
.cot-collapse-enter-active,
.cot-collapse-leave-active {
  transition: all var(--mf-duration-normal) var(--mf-ease-out);
}

.cot-expand-enter-from,
.cot-expand-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

.cot-collapse-enter-from,
.cot-collapse-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

@media (prefers-reduced-motion: reduce) {
  .cot-badge-pulse,
  .dot-live,
  .node-icon--spin {
    animation: none;
  }
}
</style>
