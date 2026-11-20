<script setup lang="ts">
import { toRefs } from 'vue'

import {
  useThinkingStreamParser,
  type StageGroupView,
  type ThinkingMode,
  type ThinkingStage,
} from '@/composables/useThinkingStreamParser'
import ThinkingCollapsedBar from './thinking/ThinkingCollapsedBar.vue'
import ThinkingHeader from './thinking/ThinkingHeader.vue'
import ThinkingStagesBar from './thinking/ThinkingStagesBar.vue'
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
        <!-- 思考链头部子组件 -->
        <ThinkingHeader
          :title="currentPreset.title"
          :sub="currentPreset.sub"
          :running="running"
          :has-completed="hasCompleted"
          :elapsed="elapsed"
          :final-duration="finalDuration"
          @toggle-collapse="toggleCollapse"
        />

        <!-- 4 阶段顶部进度条子组件 -->
        <ThinkingStagesBar
          :stages="stages"
          :current-stage-index="currentStageIndex"
          :running="running"
          :has-completed="hasCompleted"
        />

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

@keyframes blink {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.3;
  }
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
</style>
