<script setup lang="ts">
import { ArrowRight } from '@element-plus/icons-vue'
import type { GrowthTrendPointVO } from '@mindforge/shared'

import GrowthTrendChart from './GrowthTrendChart.vue'

defineProps<{
  growth: {
    points: GrowthTrendPointVO[]
    latestScore: number | null
    delta: number | null
    averageScore: number | null
    masteredCount: number
    weakCount: number
  }
}>()

const emit = defineEmits<{
  go: [path: string]
}>()
</script>

<template>
  <section v-reveal="{ delay: 260, duration: 540 }" class="ws-panel">
    <header class="ws-panel__head">
      <div class="ws-panel__title">
        <h2>能力趋势</h2>
        <span>近 90 天</span>
      </div>
      <button type="button" class="ws-text-link" @click="emit('go', '/interviews')">
        查看面试
        <el-icon><ArrowRight /></el-icon>
      </button>
    </header>

    <GrowthTrendChart
      :points="growth.points"
      :latest-score="growth.latestScore"
      :delta="growth.delta"
      :average-score="growth.averageScore"
      :mastered-count="growth.masteredCount"
      :weak-count="growth.weakCount"
    />
  </section>
</template>