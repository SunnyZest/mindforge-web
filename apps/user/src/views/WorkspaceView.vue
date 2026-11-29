<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'

import type {
  AiEngineStatus,
  GrowthTrendPointVO,
  JobApplicationStage,
  JobKanbanCardVO,
} from '@mindforge/shared'

import { growthApi } from '@/api/growth'
import { interviewApi } from '@/api/interview'
import { jobApi } from '@/api/job'
import { resumeApi } from '@/api/resume'
import { systemApi } from '@/api/system'
import { useAuthStore } from '@/stores/auth'

import WorkspaceDifferentiatorScreen from './workspace/WorkspaceDifferentiatorScreen.vue'
import WorkspaceHeroScreen from './workspace/WorkspaceHeroScreen.vue'
import WorkspaceJobsScreen from './workspace/WorkspaceJobsScreen.vue'
import WorkspacePipelineScreen from './workspace/WorkspacePipelineScreen.vue'
import WorkspaceRadarScreen from './workspace/WorkspaceRadarScreen.vue'
import WorkspaceScreenIndicator from './workspace/WorkspaceScreenIndicator.vue'
import WorkspaceTodayActions from './workspace/WorkspaceTodayActions.vue'
import WorkspaceToolkitScreen from './workspace/WorkspaceToolkitScreen.vue'

const auth = useAuthStore()

/* ========== AI 状态与全局指标 ========== */

const aiStatus = ref<AiEngineStatus | 'CHECKING'>('CHECKING')
const statsLoading = ref(true)

const stats = reactive({
  resumeCount: 0,
  totalTracked: 0,
  appliedCount: 0,
  interviewingCount: 0,
  offerCount: 0,
  upcomingScheduleCount: 0,
  totalAnswered: 0,
  weakCount: 0,
  masteredCount: 0,
  averageScore: null as number | null,
})

/** 成长曲线：全部来自 /app/growth/trend，不新增存储 */
const growth = reactive({
  points: [] as GrowthTrendPointVO[],
  latestScore: null as number | null,
  delta: null as number | null,
  averageScore: null as number | null,
  masteredCount: 0,
  weakCount: 0,
})

/* ========== 正在推进的职位 ========== */

const jobCards = ref<JobKanbanCardVO[]>([])

/** 阶段越靠后优先级越高，用于没有下一步时间时排序 */
const STAGE_PRIORITY: Record<JobApplicationStage, number> = {
  OFFER: 8,
  HR: 7,
  INTERVIEW_2: 6,
  INTERVIEW_1: 5,
  SCREENING: 4,
  APPLIED: 3,
  WISHLIST: 2,
  REJECTED: 1,
}

const recentJobs = computed(() => {
  return jobCards.value
    .filter((job) => job.applicationStage !== 'REJECTED')
    .sort((a, b) => {
      const aNext = a.nextActionAt ? new Date(a.nextActionAt).getTime() : Number.POSITIVE_INFINITY
      const bNext = b.nextActionAt ? new Date(b.nextActionAt).getTime() : Number.POSITIVE_INFINITY
      if (aNext !== bNext) return aNext - bNext
      return STAGE_PRIORITY[b.applicationStage] - STAGE_PRIORITY[a.applicationStage]
    })
    .slice(0, 3)
})

/** 正在推进的职位总数（不含已归档） */
const activeJobCount = computed(
  () => jobCards.value.filter((job) => job.applicationStage !== 'REJECTED').length,
)

/* ========== 6 个核心业务板块定义与指示器状态控制 ========== */

const SCREENS = [
  { id: 'section-hero', label: '求职总览' },
  { id: 'section-jobs', label: '正在推进' },
  { id: 'section-pipeline', label: '求职全流程' },
  { id: 'section-radar', label: '求职数据' },
  { id: 'section-toolkit', label: '常用工具' },
  { id: 'section-diff', label: '平台优势' },
]

const activeScreen = ref(0)
let observer: IntersectionObserver | null = null

function scrollToScreen(index: number): void {
  const target = document.getElementById(`workspace-section-${index}`)
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' })
    activeScreen.value = index
  }
}

onMounted(async () => {
  // 视口激活监听：自然滚动时智能点亮右侧浮动导航胶囊
  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.id
          const idx = parseInt(id.replace('workspace-section-', ''), 10)
          if (!isNaN(idx)) {
            activeScreen.value = idx
          }
        }
      })
    },
    {
      rootMargin: '-15% 0px -50% 0px',
      threshold: 0.1,
    },
  )

  const sectionEls = document.querySelectorAll('.ws-section')
  sectionEls.forEach((el) => observer?.observe(el))

  // 并行加载首页统计数据
  try {
    const tasks: Promise<unknown>[] = [
      auth.can('app:resume:read')
        ? resumeApi.page({ page: 1, pageSize: 1 }).then((r) => {
            stats.resumeCount = r.total
          })
        : Promise.resolve(),
      auth.can('app:job:read')
        ? Promise.all([jobApi.kanbanStats(), jobApi.kanban()]).then(([r, columns]) => {
            stats.totalTracked = r.totalTracked
            stats.appliedCount = r.appliedCount
            stats.interviewingCount = r.interviewingCount
            stats.offerCount = r.offerCount
            stats.upcomingScheduleCount = r.upcomingScheduleCount
            jobCards.value = columns.flatMap((column) => column.cards)
          })
        : Promise.resolve(),
      auth.can('app:interview:read')
        ? interviewApi.mistakeStats().then((r) => {
            stats.totalAnswered = r.totalAnswered
            stats.weakCount = r.weakCount
            stats.masteredCount = r.masteredCount
            stats.averageScore = r.averageScore
          })
        : Promise.resolve(),
      auth.can('app:interview:read')
        ? growthApi.trend(90).then((r) => {
            growth.points = r.points
            growth.latestScore = r.latestScore
            growth.delta = r.delta
            growth.averageScore = r.averageScore
            growth.masteredCount = r.masteredCount
            growth.weakCount = r.weakCount
          })
        : Promise.resolve(),
      systemApi
        .aiStatus()
        .then((r) => {
          aiStatus.value = r.status
        })
        .catch(() => {
          // 保持 CHECKING，不误报为离线
        }),
    ]
    await Promise.allSettled(tasks)
  } finally {
    statsLoading.value = false
  }
})

onUnmounted(() => {
  if (observer) {
    observer.disconnect()
    observer = null
  }
})
</script>

<template>
  <div class="workspace-page">
    <!-- 顶部一层极淡冷光与少量网格，其余区域保持干净底色 -->
    <div class="ws-edge-backdrop" aria-hidden="true">
      <div class="ws-edge-aura ws-edge-aura--top" />
      <div class="ws-edge-grid" />
    </div>

    <!-- 右侧屏幕快速导航指示器（无感浮动，不劫持滚轮） -->
    <WorkspaceScreenIndicator
      :active-screen="activeScreen"
      :screens="SCREENS"
      @select="scrollToScreen"
    />

    <!-- 首屏整屏，后面按内容自然滚动 -->
    <main class="ws-container">
      <!-- Section 0: 智能指挥舱 -->
      <section id="workspace-section-0" class="ws-section">
        <WorkspaceHeroScreen :ai-status="aiStatus" :stats="stats" @navigate="scrollToScreen">
          <template #hero-actions>
            <WorkspaceTodayActions :stats="stats" :loading="statsLoading" />
          </template>
        </WorkspaceHeroScreen>
      </section>

      <!-- Section 1: 正在推进的职位 -->
      <section id="workspace-section-1" class="ws-section">
        <WorkspaceJobsScreen
          :jobs="recentJobs"
          :total="activeJobCount"
          :loading="statsLoading"
        />
      </section>

      <!-- Section 2: 求职全流程演示 -->
      <section id="workspace-section-2" class="ws-section">
        <WorkspacePipelineScreen :stats="stats" />
      </section>

      <!-- Section 3: 全景战况雷达 -->
      <section id="workspace-section-3" class="ws-section">
        <WorkspaceRadarScreen :stats="stats" :growth="growth" />
      </section>

      <!-- Section 4: 常用工具快捷入口 -->
      <section id="workspace-section-4" class="ws-section">
        <WorkspaceToolkitScreen />
      </section>

      <!-- Section 5: 平台优势与差异化背书 -->
      <section id="workspace-section-5" class="ws-section">
        <WorkspaceDifferentiatorScreen />
      </section>
    </main>
  </div>
</template>

<style scoped>
.workspace-page {
  position: relative;
  width: 100%;
  min-height: 100%;
  overflow-x: hidden;
}

/* 背景层：顶部冷光 + 首屏微网格 */
.ws-edge-backdrop {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 0;
}

/* 顶部冷光：只覆盖首屏，作为全页唯一的环境色 */
.ws-edge-aura--top {
  position: absolute;
  top: -160px;
  left: 50%;
  width: 120vw;
  height: 460px;
  background: radial-gradient(
    ellipse 58% 62% at 50% 30%,
    color-mix(in srgb, var(--mf-primary) 10%, transparent) 0%,
    rgba(139, 92, 246, 0.05) 45%,
    transparent 72%
  );
  filter: blur(52px);
  transform: translateX(-50%);
}

/* 首屏微网格：只铺第一屏，边缘淡出，不再贯穿整页 */
.ws-edge-grid {
  position: absolute;
  inset: 0 0 auto;
  height: 100vh;
  pointer-events: none;
  background-image:
    linear-gradient(
      to right,
      color-mix(in srgb, var(--mf-border) 38%, transparent) 1px,
      transparent 1px
    ),
    linear-gradient(
      to bottom,
      color-mix(in srgb, var(--mf-border) 38%, transparent) 1px,
      transparent 1px
    );
  background-size: 56px 56px;
  mask-image: radial-gradient(ellipse 88% 72% at 50% 8%, #000 18%, transparent 82%);
  -webkit-mask-image: radial-gradient(ellipse 88% 72% at 50% 8%, #000 18%, transparent 82%);
  opacity: 0.38;
}

/* 首屏整屏，后面自然滚动：模块之间用固定间距衔接 */
.ws-container {
  position: relative;
  z-index: 10;
  display: flex;
  flex-direction: column;
  gap: clamp(72px, 9vh, 120px);
  width: 100%;
  max-width: 1240px;
  margin: 0 auto;
  padding: 0 clamp(24px, 4.4vw, 56px) clamp(72px, 9vh, 120px);
}

/* 除首屏外，模块按内容高度自然排布 */
.ws-section {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  width: 100%;
  min-height: 0;
  padding: 0;
  box-sizing: border-box;
}

/* 首屏保留整屏冲击力：内容垂直居中，占满视口 */
.ws-section:first-child {
  justify-content: center;
  min-height: calc(100vh - var(--mf-bar-height, 60px));
  min-height: calc(100dvh - var(--mf-bar-height, 60px));
}

@media (max-width: 1024px) {
  .ws-container {
    gap: 72px;
    padding: 0 var(--mf-space-5) 72px;
  }
}

@media (max-width: 640px) {
  .ws-container {
    gap: 56px;
    padding: 0 var(--mf-space-4) 56px;
  }
}
</style>
