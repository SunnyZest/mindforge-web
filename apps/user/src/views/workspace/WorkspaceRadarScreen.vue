<script setup lang="ts">
import { ArrowRight } from '@element-plus/icons-vue'
import { computed } from 'vue'
import { useRouter } from 'vue-router'

import type { GrowthTrendPointVO } from '@mindforge/shared'

import AnimatedNumber from '@/components/AnimatedNumber.vue'
import GrowthTrendChart from './GrowthTrendChart.vue'

const props = defineProps<{
  stats: {
    resumeCount: number
    totalTracked: number
    appliedCount: number
    interviewingCount: number
    offerCount: number
    weakCount: number
  }
  growth: {
    points: GrowthTrendPointVO[]
    latestScore: number | null
    delta: number | null
    averageScore: number | null
    masteredCount: number
    weakCount: number
  }
}>()

const router = useRouter()

const totalSubmissions = computed(() => {
  return Math.max(props.stats.totalTracked, props.stats.appliedCount, 1)
})

const conversionRate = computed(() => {
  if (props.stats.totalTracked === 0 && props.stats.appliedCount === 0) return '0.0%'
  const pass = (props.stats.interviewingCount || 0) + (props.stats.offerCount || 0)
  return `${((pass / totalSubmissions.value) * 100).toFixed(1)}%`
})

/** 漏斗按三段中的最大值取相对宽度，真实反映各阶段数量 */
const funnelMax = computed(() =>
  Math.max(
    props.stats.appliedCount,
    props.stats.interviewingCount,
    props.stats.offerCount,
    1,
  ),
)
const appliedPercent = computed(() => (props.stats.appliedCount / funnelMax.value) * 100)
const interviewingPercent = computed(
  () => (props.stats.interviewingCount / funnelMax.value) * 100,
)
const offerPercent = computed(() => (props.stats.offerCount / funnelMax.value) * 100)
</script>

<template>
  <div class="radar-screen">
    <header class="section-head">
      <h2 class="section-title">求职数据</h2>
      <p class="section-sub">面试分数、投递转化和错题分布，都来自你的真实记录。</p>
    </header>

    <div class="radar-grid">
      <div class="radar-card radar-card--growth">
        <div class="card-head">
          <span class="card-label">能力成长曲线</span>
          <span class="card-meta">近 90 天</span>
        </div>
        <GrowthTrendChart
          :points="growth.points"
          :latest-score="growth.latestScore"
          :delta="growth.delta"
          :average-score="growth.averageScore"
          :mastered-count="growth.masteredCount"
          :weak-count="growth.weakCount"
        />
      </div>

      <div class="radar-card radar-card--funnel" @click="router.push('/jobs?view=kanban')">
        <div class="card-head">
          <span class="card-label">投递转化</span>
          <span class="card-meta">转化率 {{ conversionRate }}</span>
        </div>

        <div class="funnel-value">
          <AnimatedNumber :value="stats.totalTracked || stats.appliedCount" />
          <span>个职位推进中</span>
        </div>

        <div class="funnel-rows">
          <div class="funnel-row">
            <div class="funnel-row__head">
              <span class="funnel-row__label">投递</span>
              <span class="funnel-row__num">{{ stats.appliedCount }}</span>
            </div>
            <div class="funnel-row__track">
              <div
                class="funnel-row__fill funnel-row__fill--blue"
                :style="{ width: appliedPercent + '%' }"
              />
            </div>
          </div>

          <div class="funnel-row">
            <div class="funnel-row__head">
              <span class="funnel-row__label">面试</span>
              <span class="funnel-row__num">{{ stats.interviewingCount }}</span>
            </div>
            <div class="funnel-row__track">
              <div
                class="funnel-row__fill funnel-row__fill--purple"
                :style="{ width: interviewingPercent + '%' }"
              />
            </div>
          </div>

          <div class="funnel-row">
            <div class="funnel-row__head">
              <span class="funnel-row__label">Offer</span>
              <span class="funnel-row__num">{{ stats.offerCount }}</span>
            </div>
            <div class="funnel-row__track">
              <div
                class="funnel-row__fill funnel-row__fill--emerald"
                :style="{ width: offerPercent + '%' }"
              />
            </div>
          </div>
        </div>

        <span class="funnel-foot">
          查看投递看板
          <el-icon><ArrowRight /></el-icon>
        </span>
      </div>

      <div class="stat-strip">
        <div class="stat-item" @click="router.push('/resumes')">
          <span class="stat-value">
            <AnimatedNumber :value="stats.resumeCount" />
          </span>
          <span class="stat-label">份简历</span>
        </div>

        <div class="stat-item" @click="router.push('/jobs?view=kanban')">
          <span class="stat-value">
            <AnimatedNumber :value="stats.totalTracked" />
          </span>
          <span class="stat-label">个追踪职位</span>
        </div>

        <div class="stat-item" @click="router.push('/interviews?view=mistakes')">
          <span class="stat-value">
            <AnimatedNumber :value="stats.weakCount" />
          </span>
          <span class="stat-label">道错题待重练</span>
        </div>

        <div class="stat-item" @click="router.push('/offers')">
          <span class="stat-value">
            <AnimatedNumber :value="stats.offerCount" />
          </span>
          <span class="stat-label">个 Offer</span>
        </div>
      </div>

      <div class="knowledge-row" @click="router.push('/knowledge')">
        <span class="knowledge-label">知识库</span>
        <span class="knowledge-desc">大厂面经、分布式事务、分库分表、HR 行为面</span>
        <el-icon><ArrowRight /></el-icon>
      </div>
    </div>
  </div>
</template>

<style scoped>
.radar-screen {
  display: flex;
  flex-direction: column;
  width: 100%;
}

.section-head {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: clamp(14px, 2.4vh, 36px);
}

.section-title {
  margin: 0;
  font-size: clamp(26px, 2.7vw, 34px);
  font-weight: var(--mf-weight-semibold);
  letter-spacing: -0.025em;
  line-height: 1.2;
  color: var(--mf-text-primary);
}

.section-sub {
  margin: 0;
  max-width: 640px;
  font-size: 14px;
  line-height: 1.65;
  color: var(--mf-text-secondary);
}

.radar-grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 0 clamp(24px, 4vw, 48px);
}

.radar-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 14px 0 6px;
  border-top: 1px solid var(--mf-border-soft);
}

.radar-card--growth {
  grid-column: span 8;
  gap: 8px;
}

.radar-card--funnel {
  grid-column: span 4;
  gap: var(--mf-space-4);
  cursor: pointer;
}

.card-head {
  display: flex;
  gap: var(--mf-space-2);
  align-items: baseline;
  justify-content: space-between;
}

.card-label {
  font-size: var(--mf-font-sm);
  font-weight: var(--mf-weight-semibold);
  color: var(--mf-text-primary);
}

.card-meta {
  font-size: 11px;
  color: var(--mf-text-tertiary);
}

.funnel-value {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: clamp(28px, 2.6vw, 34px);
  font-weight: var(--mf-weight-bold);
  line-height: 1.1;
  color: var(--mf-text-primary);
}

.funnel-value span {
  margin-left: 6px;
  font-family: inherit;
  font-size: 12px;
  font-weight: var(--mf-weight-normal);
  color: var(--mf-text-tertiary);
}

.funnel-rows {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.funnel-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.funnel-row__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.funnel-row__label {
  font-size: 12px;
  color: var(--mf-text-secondary);
}

.funnel-row__num {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 13px;
  font-weight: var(--mf-weight-semibold);
  color: var(--mf-text-primary);
}

.funnel-row__track {
  height: 6px;
  overflow: hidden;
  background: var(--mf-bg-subtle);
  border-radius: var(--mf-radius-pill);
}

.funnel-row__fill {
  height: 100%;
  border-radius: var(--mf-radius-pill);
  transition: width 0.8s cubic-bezier(0.16, 1, 0.3, 1);
}

.funnel-row__fill--blue {
  background: #3b82f6;
}

.funnel-row__fill--purple {
  background: #8b5cf6;
}

.funnel-row__fill--emerald {
  background: #10b981;
}

.funnel-foot {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  margin-top: auto;
  padding-top: 2px;
  font-size: 12px;
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-secondary);
  transition: color var(--mf-duration-fast) var(--mf-ease-out);
}

.radar-card--funnel:hover .funnel-foot {
  color: var(--mf-primary-text);
}

.stat-strip {
  display: grid;
  grid-column: span 12;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--mf-space-6);
  padding: 12px 0;
  border-top: 1px solid var(--mf-border-soft);
}

.stat-item {
  display: flex;
  gap: 7px;
  align-items: baseline;
  min-width: 0;
  cursor: pointer;
}

.stat-value {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 30px;
  font-weight: var(--mf-weight-bold);
  line-height: 1.1;
  color: var(--mf-text-primary);
}

.stat-label {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
  transition: color var(--mf-duration-fast) var(--mf-ease-out);
}

.stat-item:hover .stat-label {
  color: var(--mf-primary-text);
}

.knowledge-row {
  display: flex;
  grid-column: span 12;
  gap: var(--mf-space-3);
  align-items: center;
  padding: 10px 0;
  cursor: pointer;
  border-top: 1px solid var(--mf-border-soft);
}

.knowledge-label {
  flex: none;
  font-size: var(--mf-font-sm);
  font-weight: var(--mf-weight-semibold);
  color: var(--mf-text-primary);
}

.knowledge-desc {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
  white-space: nowrap;
  text-overflow: ellipsis;
}

.knowledge-row .el-icon {
  flex: none;
  color: var(--mf-text-tertiary);
  transition: color var(--mf-duration-fast) var(--mf-ease-out);
}

.knowledge-row:hover .el-icon {
  color: var(--mf-primary);
}

@media (max-width: 900px) {
  .radar-card--growth,
  .radar-card--funnel {
    grid-column: span 12;
  }

  .stat-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--mf-space-4) var(--mf-space-6);
  }
}

@media (max-width: 640px) {
  .stat-strip {
    grid-template-columns: 1fr;
  }

  .knowledge-row {
    flex-wrap: wrap;
  }

  .knowledge-desc {
    flex-basis: 100%;
    white-space: normal;
  }
}
</style>
