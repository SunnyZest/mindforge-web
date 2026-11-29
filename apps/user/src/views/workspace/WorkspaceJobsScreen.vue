<script setup lang="ts">
import { ArrowRight, Briefcase, Calendar } from '@element-plus/icons-vue'
import { useRouter } from 'vue-router'

import type { JobApplicationStage, JobKanbanCardVO } from '@mindforge/shared'

import { STAGE_TONES } from '@/features/job/composables/useJobKanban'

const props = defineProps<{
  jobs: JobKanbanCardVO[]
  total: number
  loading?: boolean
}>()

const router = useRouter()

/** 列表里用短标签，完整标签留给看板 */
const STAGE_SHORT: Record<JobApplicationStage, string> = {
  WISHLIST: '待投递',
  APPLIED: '已投递',
  SCREENING: '初筛',
  INTERVIEW_1: '一面',
  INTERVIEW_2: '二面',
  HR: 'HR 面',
  OFFER: 'Offer',
  REJECTED: '已结束',
}

/** 公司首字母底色：按公司名取一个固定色调，既区分又不抢主色 */
const MONOGRAM_TONES = [
  { bg: 'rgba(59, 130, 246, 0.12)', fg: '#2563eb' },
  { bg: 'rgba(139, 92, 246, 0.12)', fg: '#7c3aed' },
  { bg: 'rgba(16, 185, 129, 0.12)', fg: '#059669' },
  { bg: 'rgba(245, 158, 11, 0.14)', fg: '#b45309' },
  { bg: 'rgba(244, 63, 94, 0.12)', fg: '#e11d48' },
]

function monogram(job: JobKanbanCardVO): string {
  const seed = (job.companyName || job.title || '?').trim()
  return seed.charAt(0).toUpperCase()
}

function toneOf(job: JobKanbanCardVO): { bg: string; fg: string } {
  const seed = job.companyName || job.title || '?'
  let hash = 0
  for (const char of seed) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  }
  return MONOGRAM_TONES[hash % MONOGRAM_TONES.length]
}

function stageStyle(job: JobKanbanCardVO): Record<string, string> {
  const tone = STAGE_TONES[job.applicationStage]
  return {
    backgroundColor: tone.bg,
    color: tone.color,
    borderColor: tone.border,
  }
}

/** 下一步时间：今天/明天更直观，其余显示月日 */
function formatNext(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''

  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const diffDays = Math.round((target.getTime() - today.getTime()) / 86_400_000)

  if (diffDays === 0) return '今天'
  if (diffDays === 1) return '明天'
  if (diffDays === -1) return '昨天'
  return `${date.getMonth() + 1}月${date.getDate()}日`
}

function openJob(id: string): void {
  void router.push(`/jobs/${id}`)
}
</script>

<template>
  <div class="jobs-screen">
    <header class="jobs-head">
      <div class="jobs-head__title">
        <h2 class="section-title">正在推进的职位</h2>
        <span v-if="props.total > 0" class="jobs-count">共 {{ props.total }} 个</span>
      </div>

      <button
        type="button"
        class="jobs-link"
        @click="router.push('/jobs?view=kanban')"
      >
        查看投递看板
        <el-icon><ArrowRight /></el-icon>
      </button>
    </header>

    <div v-if="props.loading" class="job-list">
      <div v-for="i in 2" :key="i" class="job-skeleton" />
    </div>

    <div v-else-if="props.jobs.length" class="job-list">
      <button
        v-for="job in props.jobs"
        :key="job.id"
        type="button"
        class="job-row"
        @click="openJob(job.id)"
      >
        <span
          class="job-logo"
          :style="{ backgroundColor: toneOf(job).bg, color: toneOf(job).fg }"
        >
          {{ monogram(job) }}
        </span>

        <span class="job-main">
          <span class="job-title">{{ job.title }}</span>
          <span class="job-sub">
            {{ job.companyName || '未填写公司' }}
            <template v-if="job.location"> · {{ job.location }}</template>
          </span>
        </span>

        <span class="job-stage" :style="stageStyle(job)">
          {{ STAGE_SHORT[job.applicationStage] }}
        </span>

        <span v-if="job.matchScore !== null" class="job-meta job-meta--match">
          匹配 {{ Math.round(job.matchScore ?? 0) }}
        </span>

        <span v-if="job.nextActionAt" class="job-meta job-meta--next">
          <el-icon><Calendar /></el-icon>
          <span class="job-meta__label">下一步</span>
          {{ formatNext(job.nextActionAt ?? '') }}
        </span>

        <el-icon class="job-arrow"><ArrowRight /></el-icon>
      </button>
    </div>

    <button v-else type="button" class="job-empty" @click="router.push('/jobs')">
      <span class="job-empty__icon">
        <el-icon><Briefcase /></el-icon>
      </span>
      <span class="job-empty__body">
        <span class="job-empty__title">还没有目标职位</span>
        <span class="job-empty__desc">
          添加一个想投的岗位，首页会开始记录投递进度和下一步时间。
        </span>
      </span>
      <el-icon class="job-arrow"><ArrowRight /></el-icon>
    </button>
  </div>
</template>

<style scoped>
.jobs-screen {
  display: flex;
  flex-direction: column;
  width: 100%;
}

.jobs-head {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-3);
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: var(--mf-space-2);
}

.jobs-head__title {
  display: flex;
  gap: 10px;
  align-items: baseline;
}

.section-title {
  margin: 0;
  font-size: clamp(20px, 2vw, 24px);
  font-weight: var(--mf-weight-semibold);
  letter-spacing: -0.02em;
  line-height: 1.2;
  color: var(--mf-text-primary);
}

.jobs-count {
  font-size: 12px;
  color: var(--mf-text-tertiary);
}

.jobs-link {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  padding: 0;
  font-size: 12px;
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-secondary);
  cursor: pointer;
  background: none;
  border: none;
  transition: color var(--mf-duration-fast) var(--mf-ease-out);
}

.jobs-link:hover {
  color: var(--mf-primary-text);
}

.job-list {
  display: flex;
  flex-direction: column;
}

.job-row {
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr) auto auto auto 16px;
  gap: 14px;
  align-items: center;
  width: 100%;
  padding: 14px 6px;
  text-align: left;
  cursor: pointer;
  background: none;
  border: none;
  border-top: 1px solid var(--mf-border-soft);
  transition: background-color 0.16s ease;
}

.job-row:hover {
  background: color-mix(in srgb, var(--mf-text-primary) 3.5%, transparent);
}

.job-logo {
  display: grid;
  flex: none;
  place-items: center;
  width: 40px;
  height: 40px;
  font-size: 15px;
  font-weight: var(--mf-weight-semibold);
  border-radius: 10px;
}

.job-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.job-title {
  overflow: hidden;
  font-size: 14.5px;
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-primary);
  white-space: nowrap;
  text-overflow: ellipsis;
}

.job-sub {
  overflow: hidden;
  font-size: 12px;
  color: var(--mf-text-secondary);
  white-space: nowrap;
  text-overflow: ellipsis;
}

.job-stage {
  flex: none;
  padding: 2px 8px;
  font-size: 11px;
  font-weight: var(--mf-weight-medium);
  white-space: nowrap;
  border: 1px solid transparent;
  border-radius: var(--mf-radius-pill);
}

.job-meta {
  font-size: 12px;
  color: var(--mf-text-tertiary);
  white-space: nowrap;
}

.job-meta--next {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  color: var(--mf-text-secondary);
}

.job-meta--next .el-icon {
  font-size: 13px;
}

.job-meta__label {
  color: var(--mf-text-tertiary);
}

.job-arrow {
  color: var(--mf-text-tertiary);
  transition:
    color var(--mf-duration-fast) var(--mf-ease-out),
    transform var(--mf-duration-fast) var(--mf-ease-out);
}

.job-row:hover .job-arrow {
  color: var(--mf-primary);
  transform: translateX(3px);
}

.job-empty {
  display: flex;
  gap: 14px;
  align-items: center;
  width: 100%;
  padding: 20px 6px;
  text-align: left;
  cursor: pointer;
  background: none;
  border: none;
  border-top: 1px solid var(--mf-border-soft);
  transition: background-color 0.16s ease;
}

.job-empty:hover {
  background: color-mix(in srgb, var(--mf-text-primary) 3.5%, transparent);
}

.job-empty__icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 40px;
  height: 40px;
  font-size: 18px;
  color: var(--mf-primary-text);
  background: var(--mf-primary-subtle);
  border-radius: 10px;
}

.job-empty__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.job-empty__title {
  font-size: 14px;
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-primary);
}

.job-empty__desc {
  font-size: 12px;
  line-height: 1.5;
  color: var(--mf-text-secondary);
}

.job-skeleton {
  height: 56px;
  margin: 3px 0;
  background: var(--mf-glass-subtle);
  border-radius: 10px;
  animation: job-pulse 1.4s ease-in-out infinite;
}

@keyframes job-pulse {
  0%,
  100% {
    opacity: 0.55;
  }
  50% {
    opacity: 1;
  }
}

@media (max-width: 900px) {
  .job-row {
    grid-template-columns: 40px minmax(0, 1fr) auto auto 16px;
  }

  .job-meta--match {
    display: none;
  }
}

@media (max-width: 640px) {
  .job-row {
    grid-template-columns: 36px minmax(0, 1fr) auto 16px;
    gap: 10px;
  }

  .job-logo {
    width: 36px;
    height: 36px;
    font-size: 14px;
  }

  .job-meta--next {
    display: none;
  }
}
</style>
