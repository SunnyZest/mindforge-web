<script setup lang="ts">
import type { WorkspacePipelineStep } from './useWorkspaceDashboard'

defineProps<{
  steps: WorkspacePipelineStep[]
}>()

const emit = defineEmits<{
  go: [path: string]
}>()
</script>

<template>
  <section v-reveal="{ delay: 200, duration: 540 }" class="ws-panel">
    <header class="ws-panel__head">
      <div class="ws-panel__title">
        <h2>求职流程</h2>
        <span>从简历到 Offer</span>
      </div>
    </header>

    <div class="ws-pipeline">
      <button
        v-for="(step, index) in steps"
        :key="step.key"
        type="button"
        class="ws-step"
        :class="`ws-step--${step.key}`"
        @click="emit('go', step.path)"
      >
        <span class="ws-step__index">0{{ index + 1 }}</span>
        <el-icon class="ws-step__icon"><component :is="step.icon" /></el-icon>
        <span class="ws-step__value">{{ step.value }}</span>
        <span class="ws-step__label">{{ step.label }}</span>
      </button>
    </div>
  </section>
</template>