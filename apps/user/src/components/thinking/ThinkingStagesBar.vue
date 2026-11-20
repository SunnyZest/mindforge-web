<script setup lang="ts">
import { Check, Loading } from '@element-plus/icons-vue'
import type { ThinkingStage } from '@/composables/useThinkingStreamParser'

defineProps<{
  stages: ThinkingStage[]
  currentStageIndex: number
  running: boolean
  hasCompleted: boolean
}>()
</script>

<template>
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
</template>

<style scoped>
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

@media (prefers-reduced-motion: reduce) {
  .node-icon--spin {
    animation: none;
  }
}
</style>
