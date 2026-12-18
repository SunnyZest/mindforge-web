<script setup lang="ts">
import { ArrowRight } from '@element-plus/icons-vue'

import AnimatedNumber from '@/components/AnimatedNumber.vue'

import type { WorkspaceStats } from './useWorkspaceDashboard'

defineProps<{
  stats: WorkspaceStats
  conversionRate: string
}>()

const emit = defineEmits<{
  go: [path: string]
}>()
</script>

<template>
  <section v-reveal="{ delay: 80, duration: 540 }" class="ws-metrics" aria-label="求职概览">
    <button type="button" class="ws-metric ws-metric--apply" @click="emit('go', '/jobs?view=kanban')">
      <span class="ws-metric__label">在投职位</span>
      <span class="ws-metric__value">
        <AnimatedNumber :value="stats.appliedCount" />
      </span>
      <span class="ws-metric__foot">
        共追踪 {{ stats.totalTracked }} 个
        <el-icon><ArrowRight /></el-icon>
      </span>
    </button>

    <button type="button" class="ws-metric ws-metric--score" @click="emit('go', '/interviews')">
      <span class="ws-metric__label">面试均分</span>
      <span class="ws-metric__value">
        <template v-if="stats.averageScore !== null">
          <AnimatedNumber :value="stats.averageScore" :decimals="1" />
        </template>
        <template v-else>—</template>
      </span>
      <span class="ws-metric__foot">
        已掌握 {{ stats.masteredCount }} 个考点
        <el-icon><ArrowRight /></el-icon>
      </span>
    </button>

    <button
      type="button"
      class="ws-metric ws-metric--weak"
      @click="emit('go', '/interviews?view=mistakes')"
    >
      <span class="ws-metric__label">待攻克</span>
      <span class="ws-metric__value">
        <AnimatedNumber :value="stats.weakCount" />
      </span>
      <span class="ws-metric__foot">
        从 {{ stats.totalAnswered }} 道已答题中归集
        <el-icon><ArrowRight /></el-icon>
      </span>
    </button>

    <button type="button" class="ws-metric ws-metric--offer" @click="emit('go', '/offers')">
      <span class="ws-metric__label">Offer</span>
      <span class="ws-metric__value">
        <AnimatedNumber :value="stats.offerCount" />
      </span>
      <span class="ws-metric__foot">
        转化率 {{ conversionRate }}
        <el-icon><ArrowRight /></el-icon>
      </span>
    </button>
  </section>
</template>