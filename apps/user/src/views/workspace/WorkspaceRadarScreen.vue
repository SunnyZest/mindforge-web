<script setup lang="ts">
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
</script>

<template>
  <div class="radar-screen">
    <!-- 屏头 -->
    <div v-reveal="{ delay: 0, duration: 720 }" class="screen-meta">
      <div>
        <div class="screen-tag radar-tag">02 · 求职战况</div>
        <h2 class="screen-title">全景求职战况</h2>
        <p class="screen-desc">
          投递、面试、错题一屏掌握
        </p>
      </div>
    </div>

    <!-- Bento Grid 便当盒网格 -->
    <div class="bento-grid">
      <!-- 卡 0: 能力成长曲线 (跨 4 列，优先展示"看得见的进步") -->
      <div
        v-reveal="{ delay: 40, beam: true }"
        class="bento-card col-span-4 growth-card"
      >
        <div class="bento-header">
          <div>
            <div class="bento-label">能力成长曲线</div>
          </div>
          <span class="bento-badge badge-blue">看得见的进步</span>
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

      <!-- 卡 1: 投递全流程漏斗 (跨 2 列) -->
      <div
        v-reveal="{ delay: 80, beam: true }"
        class="bento-card col-span-2"
        @click="router.push('/jobs?view=kanban')"
      >
        <div class="bento-header">
          <div>
            <div class="bento-label">投递全流程转化漏斗</div>
            <div class="bento-num text-primary">
              <AnimatedNumber :value="stats.totalTracked || stats.appliedCount" />
              <span class="bento-unit">个岗位推进中</span>
            </div>
          </div>
          <span class="bento-badge badge-blue">综合转化率 {{ conversionRate }}</span>
        </div>

        <div class="funnel-container">
          <div class="funnel-labels">
            <span>投递进行 ({{ stats.appliedCount }})</span>
            <span>面试推进 ({{ stats.interviewingCount }})</span>
            <span>已获 Offer ({{ stats.offerCount }})</span>
          </div>
          <div class="funnel-track">
            <div class="funnel-seg seg-blue" :style="{ width: '45%' }" />
            <div class="funnel-seg seg-purple" :style="{ width: '35%' }" />
            <div class="funnel-seg seg-emerald" :style="{ width: '20%' }" />
          </div>
        </div>
      </div>

      <!-- 卡 2: 简历底座版本 -->
      <div
        v-reveal="{ delay: 160, beam: true }"
        class="bento-card"
        @click="router.push('/resumes')"
      >
        <div class="bento-header">
          <div class="bento-label">简历版本管理</div>
          <span class="bento-badge badge-blue">已就绪</span>
        </div>
        <div class="bento-num text-primary">
          <AnimatedNumber :value="stats.resumeCount" />
          <span class="bento-unit">份</span>
        </div>
        <div class="bento-caption">主投岗位：Java 研发 / 架构师</div>
      </div>

      <!-- 卡 3: 追踪职位看板 -->
      <div
        v-reveal="{ delay: 240, beam: true }"
        class="bento-card"
        @click="router.push('/jobs?view=kanban')"
      >
        <div class="bento-header">
          <div class="bento-label">关注追踪职位</div>
          <span class="bento-badge badge-purple">动态更新</span>
        </div>
        <div class="bento-num text-purple">
          <AnimatedNumber :value="stats.totalTracked" />
          <span class="bento-unit">个</span>
        </div>
        <div class="bento-caption">跟进阶段与日程安排已就绪</div>
      </div>

      <!-- 卡 4: 待攻克错题本 -->
      <div
        v-reveal="{ delay: 300, beam: true }"
        class="bento-card"
        @click="router.push('/interviews?view=mistakes')"
      >
        <div class="bento-header">
          <div class="bento-label">待攻克错题分类</div>
          <span class="bento-badge badge-rose">建议重练</span>
        </div>
        <div class="bento-num text-rose">
          <AnimatedNumber :value="stats.weakCount" />
          <span class="bento-unit">题</span>
        </div>
        <div class="bento-caption">高并发架构 / MySQL 锁机制</div>
      </div>

      <!-- 卡 5: 已获 Offer 意向 -->
      <div
        v-reveal="{ delay: 360, beam: true }"
        class="bento-card"
        @click="router.push('/offers')"
      >
        <div class="bento-header">
          <div class="bento-label">已获 Offer 意向</div>
          <span class="bento-badge badge-emerald">五项对比</span>
        </div>
        <div class="bento-num text-emerald">
          <AnimatedNumber :value="stats.offerCount" />
          <span class="bento-unit">份</span>
        </div>
        <div class="bento-caption">薪酬/技术/平台综合测算</div>
      </div>

      <!-- 卡 6: 官方智库与我的资料联动 (跨 2 列) -->
      <div
        v-reveal="{ delay: 420, beam: true }"
        class="bento-card col-span-2"
        @click="router.push('/knowledge')"
      >
        <div class="bento-header">
          <div>
            <div class="bento-label">官方智库与我的资料联动</div>
          </div>
          <span class="bento-badge badge-cyan">大厂面经</span>
        </div>

        <div class="tags-cluster">
          <span class="tag-chip">阿里/腾讯后端高频真题</span>
          <span class="tag-chip">分布式事务一致性演进</span>
          <span class="tag-chip">海量数据与分库分表实战</span>
          <span class="tag-chip">HR 综合行为面深度防雷</span>
        </div>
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

.screen-meta {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: var(--mf-space-6);
}

.screen-tag {
  display: inline-flex;
  align-items: center;
  margin-bottom: 8px;
  font-size: 11px;
  font-weight: var(--mf-weight-bold);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--mf-success-text);
}

.screen-title {
  margin: 0 0 4px;
  font-size: clamp(24px, 2.8vw, 32px);
  font-weight: var(--mf-weight-bold);
  letter-spacing: -0.02em;
  color: var(--mf-text-primary);
}

.screen-desc {
  margin: 0;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
}

/* Bento Grid：只保留分隔线与留白，不再使用卡片容器 */
.bento-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0 var(--mf-space-6);
}

.bento-card {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 175px;
  padding: var(--mf-space-5) 0;
  border-top: 1px solid var(--mf-border-soft);
  cursor: pointer;
}

.bento-card:hover .bento-label {
  color: var(--mf-primary);
}

.bento-card.col-span-2 {
  grid-column: span 2;
}

.bento-card.col-span-4 {
  grid-column: span 4;
}

.growth-card {
  cursor: default;
  gap: var(--mf-space-4);
}

.growth-card:hover .bento-label {
  color: var(--mf-text-secondary);
}

.bento-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.bento-label {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
  font-weight: var(--mf-weight-semibold);
}

.bento-num {
  font-size: 32px;
  font-weight: var(--mf-weight-bold);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  line-height: 1.1;
  margin: 10px 0 4px;
}

.bento-unit {
  font-size: 13px;
  font-weight: var(--mf-weight-normal);
  color: var(--mf-text-tertiary);
  margin-left: 6px;
}

.bento-caption {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.bento-badge {
  font-size: 11px;
  font-weight: var(--mf-weight-semibold);
  padding: 0;
}

.badge-blue {
  color: var(--mf-primary);
}

.badge-purple {
  color: #8b5cf6;
}

.badge-rose {
  color: #f43f5e;
}

.badge-emerald {
  color: #10b981;
}

.badge-cyan {
  color: #06b6d4;
}

/* 漏斗条 */
.funnel-container {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: var(--mf-space-3);
}

.funnel-labels {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: var(--mf-text-secondary);
}

.funnel-track {
  height: 6px;
  border-radius: 9999px;
  background: var(--mf-bg-subtle);
  display: flex;
  overflow: hidden;
  gap: 2px;
}

.funnel-seg {
  height: 100%;
  border-radius: 9999px;
  transition: width 0.8s cubic-bezier(0.16, 1, 0.3, 1);
}

.seg-blue { background: #3b82f6; }
.seg-purple { background: #8b5cf6; }
.seg-emerald { background: #10b981; }

/* 标签云簇：纯文本列表，不用胶囊 */
.tags-cluster {
  display: flex;
  flex-wrap: wrap;
  gap: 6px var(--mf-space-4);
  margin-top: 10px;
}

.tag-chip {
  font-size: 12px;
  color: var(--mf-text-secondary);
}

.tag-chip::before {
  content: '#';
  margin-right: 3px;
  color: var(--mf-text-tertiary);
}

.bento-card:hover .tag-chip {
  color: var(--mf-text-primary);
}

.text-primary { color: #3b82f6; }
.text-purple { color: #8b5cf6; }
.text-rose { color: #f43f5e; }
.text-emerald { color: #10b981; }

@media (max-width: 1024px) {
  .bento-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 640px) {
  .bento-grid {
    grid-template-columns: 1fr;
  }
  .bento-card.col-span-2 {
    grid-column: span 1;
  }
}
</style>
