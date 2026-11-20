<script setup lang="ts">
import { Check, Loading } from '@element-plus/icons-vue'
import type { StageGroupView } from '@/composables/useThinkingStreamParser'

defineProps<{
  running: boolean
  hasCompleted: boolean
  visibleGroups: StageGroupView[]
}>()

const timelineBodyRef = defineModel<HTMLDivElement | null>('timelineBodyRef')
</script>

<template>
  <div class="thought-card">
    <div class="thought-card__head">
      <div class="thought-card__label">
        <span class="thought-dot" :class="{ 'thought-dot--done': !running && hasCompleted }" />
        <span>思考过程</span>
      </div>
      <span class="engine-pill">MindForge AI Engine</span>
    </div>

    <div ref="timelineBodyRef" class="thought-timeline">
      <div
        v-for="(group, gIdx) in visibleGroups"
        :key="group.name"
        class="tl-group"
        :class="{ 'tl-group--active': group.status === 'active' }"
      >
        <!-- 左侧时间轴轨道 -->
        <div class="tl-rail">
          <span class="tl-node" :class="`tl-node--${group.status}`">
            <el-icon v-if="group.status === 'done'" class="tl-node__check"><Check /></el-icon>
            <span v-else class="tl-node__pulse" />
          </span>
          <span v-if="gIdx < visibleGroups.length - 1" class="tl-line" />
        </div>

        <!-- 右侧阶段标题 + 子推理步骤 -->
        <div class="tl-content">
          <div class="tl-head">
            <span class="tl-stage-title">{{ group.label }}</span>
            <span class="tl-stage-state" :class="`tl-stage-state--${group.status}`">
              {{ group.status === 'done' ? '已完成' : '推理中' }}
            </span>
          </div>

          <ul class="tl-steps">
            <li
              v-for="(item, iIdx) in group.items"
              :key="`${group.name}-${iIdx}`"
              class="tl-step"
              :class="{ 'tl-step--current': item.isCurrent }"
            >
              <span class="tl-step__bullet" />
              <span class="tl-step__text">{{ item.text }}</span>
              <span v-if="item.isCurrent" class="tl-cursor" aria-hidden="true" />
            </li>
          </ul>
        </div>
      </div>

      <!-- 初始化首帧 -->
      <div v-if="running && visibleGroups.length === 0" class="tl-init">
        <el-icon class="is-loading"><Loading /></el-icon>
        <span>正在初始化认知上下文，准备进入推理阶段…</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.thought-card {
  display: flex;
  flex-direction: column;
  border-radius: var(--mf-radius-lg);
  border: 1px solid var(--mf-glass-border-soft);
  background: color-mix(in srgb, var(--mf-bg-surface) 84%, transparent);
  overflow: hidden;
}

.thought-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 9px 14px;
  background: var(--mf-glass-tint);
  border-bottom: 1px solid var(--mf-glass-border-soft);
}

.thought-card__label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 600;
  color: var(--mf-text-secondary);
}

.thought-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #8b5cf6;
  box-shadow: 0 0 0 3px rgb(139 92 246 / 18%);
  animation: blink 1.4s infinite ease-in-out;
}

.thought-dot--done {
  background: var(--mf-success);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--mf-success) 20%, transparent);
  animation: none;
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

.engine-pill {
  padding: 2px 10px;
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.01em;
  color: var(--mf-primary-text);
  background: var(--mf-primary-subtle);
  border: 1px solid color-mix(in srgb, var(--mf-primary) 22%, transparent);
  border-radius: var(--mf-radius-pill);
}

.thought-timeline {
  padding: 14px 16px;
  max-height: 220px;
  min-height: 112px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  scrollbar-width: thin;
}

.tl-group {
  display: grid;
  grid-template-columns: 20px 1fr;
  gap: 10px;
}

.tl-rail {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 2px;
}

.tl-node {
  display: grid;
  place-items: center;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  flex: none;
}

.tl-node--done {
  background: var(--mf-success-subtle);
  color: var(--mf-success-text);
  border: 1px solid color-mix(in srgb, var(--mf-success) 38%, transparent);
}

.tl-node__check {
  font-size: 10px;
}

.tl-node--active {
  background: rgb(139 92 246 / 14%);
  border: 1px solid rgb(139 92 246 / 45%);
}

.tl-node__pulse {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #8b5cf6;
  animation: blink 1.1s infinite ease-in-out;
}

.tl-line {
  width: 1.5px;
  flex: 1;
  min-height: 14px;
  margin: 4px 0;
  background: var(--mf-glass-border-soft);
}

.tl-content {
  padding-bottom: 12px;
  min-width: 0;
}

.tl-group:last-child .tl-content {
  padding-bottom: 2px;
}

.tl-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.tl-stage-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--mf-text-primary);
}

.tl-stage-state {
  padding: 0 7px;
  font-size: 11px;
  line-height: 18px;
  border-radius: var(--mf-radius-pill);
}

.tl-stage-state--done {
  color: var(--mf-success-text);
  background: var(--mf-success-subtle);
}

.tl-stage-state--active {
  color: #8b5cf6;
  background: rgb(139 92 246 / 12%);
}

.tl-steps {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.tl-step {
  display: flex;
  align-items: baseline;
  gap: 8px;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--mf-text-secondary);
}

.tl-step--current {
  color: var(--mf-text-primary);
  font-weight: 500;
}

.tl-step__bullet {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  flex: none;
  transform: translateY(-2px);
  background: var(--mf-text-tertiary);
  opacity: 0.7;
}

.tl-step--current .tl-step__bullet {
  background: #8b5cf6;
  opacity: 1;
}

.tl-step__text {
  overflow-wrap: anywhere;
}

.tl-cursor {
  display: inline-block;
  width: 2px;
  height: 12px;
  margin-left: 2px;
  border-radius: 1px;
  vertical-align: -1px;
  background: #8b5cf6;
  animation: blink 0.9s step-end infinite;
}

.tl-init {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  color: var(--mf-text-tertiary);
}

@media (prefers-reduced-motion: reduce) {
  .thought-dot,
  .tl-node__pulse,
  .tl-cursor {
    animation: none;
  }
}
</style>
