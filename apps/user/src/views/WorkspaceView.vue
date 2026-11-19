<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'

import type { AiEngineStatus } from '@mindforge/shared'

import { interviewApi } from '@/api/interview'
import { jobApi } from '@/api/job'
import { resumeApi } from '@/api/resume'
import { systemApi } from '@/api/system'
import { useAuthStore } from '@/stores/auth'

import WorkspaceHeroScreen from './workspace/WorkspaceHeroScreen.vue'
import WorkspacePipelineScreen from './workspace/WorkspacePipelineScreen.vue'
import WorkspaceRadarScreen from './workspace/WorkspaceRadarScreen.vue'
import WorkspaceScreenIndicator from './workspace/WorkspaceScreenIndicator.vue'
import WorkspaceToolkitScreen from './workspace/WorkspaceToolkitScreen.vue'

const auth = useAuthStore()

/* ========== AI 引擎状态与全局指标 ========== */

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

/* ========== 全屏 4 幕定义与状态控制 ========== */

const SCREENS = [
  { id: 'screen-hero', label: '智能指挥舱', tag: '01' },
  { id: 'screen-pipeline', label: '3步通关链路', tag: '02' },
  { id: 'screen-radar', label: '全景战况雷达', tag: '03' },
  { id: 'screen-toolkit', label: '高频算子矩阵', tag: '04' },
]

const activeScreen = ref(0)
const fullpageContainer = ref<HTMLElement | null>(null)
let observer: IntersectionObserver | null = null

const BG_ACCENTS = [
  'radial-gradient(circle at 50% 15%, rgba(59, 130, 246, 0.12) 0%, transparent 60%)',
  'radial-gradient(circle at 50% 45%, rgba(139, 92, 246, 0.12) 0%, transparent 60%)',
  'radial-gradient(circle at 50% 50%, rgba(16, 185, 129, 0.11) 0%, transparent 60%)',
  'radial-gradient(circle at 50% 80%, rgba(245, 158, 11, 0.10) 0%, transparent 60%)',
]

const currentBg = computed(() => BG_ACCENTS[activeScreen.value] || BG_ACCENTS[0])

function scrollToScreen(index: number): void {
  const target = document.getElementById(`workspace-screen-${index}`)
  if (target) {
    target.scrollIntoView({ behavior: 'smooth' })
    activeScreen.value = index
  }
}

onMounted(async () => {
  // 调整外层 UserLayout 主视口为无边距全屏滚动模式
  const mainEl = document.querySelector('.layout__main') as HTMLElement | null
  if (mainEl) {
    mainEl.style.padding = '0'
    mainEl.style.overflow = 'hidden'
  }

  // 监听分屏切入视口并自动点亮动画
  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-active')
          const id = entry.target.id
          const idx = parseInt(id.replace('workspace-screen-', ''), 10)
          if (!isNaN(idx)) {
            activeScreen.value = idx
          }
        }
      })
    },
    {
      root: fullpageContainer.value,
      threshold: 0.35,
    },
  )

  const screenEls = document.querySelectorAll('.ws-screen')
  screenEls.forEach((el) => observer?.observe(el))

  // 第一屏默认激活
  const firstScreen = document.getElementById('workspace-screen-0')
  if (firstScreen) {
    firstScreen.classList.add('is-active')
  }

  // 并行加载首页统计数据
  try {
    const tasks: Promise<unknown>[] = [
      auth.can('app:resume:read')
        ? resumeApi.page({ page: 1, pageSize: 1 }).then((r) => {
            stats.resumeCount = r.total
          })
        : Promise.resolve(),
      auth.can('app:job:read')
        ? jobApi.kanbanStats().then((r) => {
            stats.totalTracked = r.totalTracked
            stats.appliedCount = r.appliedCount
            stats.interviewingCount = r.interviewingCount
            stats.offerCount = r.offerCount
            stats.upcomingScheduleCount = r.upcomingScheduleCount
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
  const mainEl = document.querySelector('.layout__main') as HTMLElement | null
  if (mainEl) {
    mainEl.style.padding = ''
    mainEl.style.overflow = ''
  }
})
</script>

<template>
  <div class="workspace-page">
    <!-- 流动渐变光晕背景 -->
    <div
      class="ws-ambient-bg"
      :style="{ backgroundImage: currentBg }"
    />

    <!-- 右侧屏幕快速导航指示器 -->
    <WorkspaceScreenIndicator
      :active-screen="activeScreen"
      :screens="SCREENS"
      @select="scrollToScreen"
    />

    <!-- 全屏分屏吸附主容器 -->
    <main
      ref="fullpageContainer"
      class="ws-fullpage"
    >
      <!-- Screen 0: 智能指挥舱 -->
      <section
        id="workspace-screen-0"
        class="ws-screen"
      >
        <WorkspaceHeroScreen
          :ai-status="aiStatus"
          :stats="stats"
          @navigate="scrollToScreen"
        />
      </section>

      <!-- Screen 1: 求职核心链路演播厅 -->
      <section
        id="workspace-screen-1"
        class="ws-screen"
      >
        <WorkspacePipelineScreen
          :stats="stats"
        />
      </section>

      <!-- Screen 2: 全景战况雷达 -->
      <section
        id="workspace-screen-2"
        class="ws-screen"
      >
        <WorkspaceRadarScreen
          :stats="stats"
        />
      </section>

      <!-- Screen 3: 高频 AI 算子快捷舱 -->
      <section
        id="workspace-screen-3"
        class="ws-screen"
      >
        <WorkspaceToolkitScreen
          @navigate="scrollToScreen"
        />
      </section>
    </main>
  </div>
</template>

<style scoped>
.workspace-page {
  position: relative;
  width: 100%;
  height: calc(100vh - 60px);
  overflow: hidden;
}

/* 流动光晕底色 */
.ws-ambient-bg {
  position: fixed;
  inset: 60px 0 0 0;
  pointer-events: none;
  z-index: 0;
  transition: background-image 0.8s cubic-bezier(0.16, 1, 0.3, 1);
}

/* 全屏吸附滚动容器 */
.ws-fullpage {
  position: relative;
  z-index: 10;
  width: 100%;
  height: 100%;
  overflow-y: scroll;
  scroll-snap-type: y mandatory;
  scroll-behavior: smooth;
  scrollbar-width: thin;
  scrollbar-color: rgba(148, 163, 184, 0.3) transparent;
}

.ws-fullpage::-webkit-scrollbar {
  width: 6px;
}

.ws-fullpage::-webkit-scrollbar-thumb {
  background-color: rgba(148, 163, 184, 0.3);
  border-radius: 9999px;
}

/* 独立幕 (Screen) */
.ws-screen {
  position: relative;
  width: 100%;
  height: calc(100vh - 60px);
  min-height: calc(100vh - 60px);
  scroll-snap-align: start;
  scroll-snap-stop: always;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  box-sizing: border-box;
  padding: 40px 60px;
}

/* 渐进浮现动效（通过 is-active 激活动画阶梯） */
:deep(.ws-reveal) {
  opacity: 0;
  transform: translateY(22px) scale(0.985);
  filter: blur(6px);
  transition: opacity 0.75s cubic-bezier(0.16, 1, 0.3, 1),
              transform 0.75s cubic-bezier(0.16, 1, 0.3, 1),
              filter 0.75s cubic-bezier(0.16, 1, 0.3, 1);
  will-change: opacity, transform, filter;
}

:deep(.ws-screen.is-active .ws-reveal) {
  opacity: 1;
  transform: translateY(0) scale(1);
  filter: blur(0);
}

:deep(.ws-delay-1) { transition-delay: 0.05s; }
:deep(.ws-delay-2) { transition-delay: 0.16s; }
:deep(.ws-delay-3) { transition-delay: 0.28s; }
:deep(.ws-delay-4) { transition-delay: 0.42s; }
:deep(.ws-delay-5) { transition-delay: 0.56s; }

/* 无障碍与屏幕降级响应 */
@media (prefers-reduced-motion: reduce) {
  .ws-fullpage {
    scroll-behavior: auto;
  }
  :deep(.ws-reveal) {
    opacity: 1 !important;
    transform: none !important;
    filter: none !important;
    transition: none !important;
  }
}

@media (max-height: 720px), (max-width: 1024px) {
  .workspace-page {
    height: auto;
    overflow: visible;
  }
  .ws-fullpage {
    scroll-snap-type: none;
    height: auto;
    overflow-y: visible;
  }
  .ws-screen {
    height: auto;
    min-height: auto;
    padding: 60px 24px;
  }
}
</style>
