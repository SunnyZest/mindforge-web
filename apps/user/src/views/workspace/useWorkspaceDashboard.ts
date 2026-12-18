import {
  Briefcase,
  Calendar,
  Collection,
  Document,
  Microphone,
  Trophy,
} from '@element-plus/icons-vue'
import { computed, onMounted, reactive, ref, type Component } from 'vue'

import {
  JOB_EVENT_TYPE_LABELS,
  type AiEngineStatus,
  type AiQuotaVO,
  type GrowthTrendPointVO,
  type JobApplicationStage,
  type JobEventVO,
  type JobKanbanCardVO,
} from '@mindforge/shared'

import { calendarApi } from '@/api/calendar'
import { growthApi } from '@/api/growth'
import { interviewApi } from '@/api/interview'
import { jobApi } from '@/api/job'
import { resumeApi } from '@/api/resume'
import { systemApi } from '@/api/system'
import { formatToday, greetingFor, useNow } from '@/composables/useNow'
import { companyTone } from '@/features/job/composables/useJobKanban'
import { useAuthStore } from '@/stores/auth'

export interface WorkspaceStats {
  resumeCount: number
  totalTracked: number
  appliedCount: number
  interviewingCount: number
  offerCount: number
  upcomingScheduleCount: number
  totalAnswered: number
  weakCount: number
  masteredCount: number
  averageScore: number | null
}

export interface WorkspaceQuickLink {
  label: string
  desc: string
  path: string
  icon: Component
}

export interface WorkspacePipelineStep {
  key: string
  label: string
  value: number
  path: string
  icon: Component
}

export const STAGE_PRIORITY: Record<JobApplicationStage, number> = {
  OFFER: 8,
  HR: 7,
  INTERVIEW_2: 6,
  INTERVIEW_1: 5,
  SCREENING: 4,
  APPLIED: 3,
  WISHLIST: 2,
  REJECTED: 1,
}

export const STAGE_SHORT: Record<JobApplicationStage, string> = {
  WISHLIST: '待投递',
  APPLIED: '已投递',
  SCREENING: '初筛',
  INTERVIEW_1: '一面',
  INTERVIEW_2: '二面',
  HR: 'HR 面',
  OFFER: 'Offer',
  REJECTED: '已结束',
}

export const STAGE_TONE: Record<JobApplicationStage, string> = {
  WISHLIST: 'neutral',
  APPLIED: 'primary',
  SCREENING: 'cyan',
  INTERVIEW_1: 'purple',
  INTERVIEW_2: 'indigo',
  HR: 'accent',
  OFFER: 'success',
  REJECTED: 'neutral',
}

export const AI_STATUS_META: Record<
  AiEngineStatus | 'CHECKING',
  { tone: string; label: string; hint: string }
> = {
  CHECKING: { tone: 'neutral', label: '检测 AI 服务', hint: '正在确认模型连接' },
  READY: { tone: 'success', label: 'AI 已就绪', hint: '简历、面试与问答可用' },
  DEGRADED: { tone: 'warning', label: 'AI 未配置完成', hint: '部分生成功能不可用' },
  OFFLINE: { tone: 'danger', label: 'AI 暂不可用', hint: '模型服务连接失败' },
}

export const QUICK_LINKS: WorkspaceQuickLink[] = [
  { label: '新建面试', desc: '按岗位和简历出题', path: '/interviews', icon: Microphone },
  { label: '导入邀约', desc: '识别时间并加入日历', path: '/jobs?view=calendar', icon: Calendar },
  { label: '知识库', desc: '面经与技术文档', path: '/knowledge', icon: Collection },
]

export function useWorkspaceDashboard() {
  const auth = useAuthStore()
  const now = useNow()

  const aiStatus = ref<AiEngineStatus | 'CHECKING'>('CHECKING')
  const aiQuota = ref<AiQuotaVO[]>([])
  const loading = ref(true)
  const loadFailed = ref(false)
  const retrying = ref(false)

  const stats = reactive<WorkspaceStats>({
    resumeCount: 0,
    totalTracked: 0,
    appliedCount: 0,
    interviewingCount: 0,
    offerCount: 0,
    upcomingScheduleCount: 0,
    totalAnswered: 0,
    weakCount: 0,
    masteredCount: 0,
    averageScore: null,
  })

  const growth = reactive({
    points: [] as GrowthTrendPointVO[],
    latestScore: null as number | null,
    delta: null as number | null,
    averageScore: null as number | null,
    masteredCount: 0,
    weakCount: 0,
  })

  const jobCards = ref<JobKanbanCardVO[]>([])
  const upcomingEvents = ref<JobEventVO[]>([])

  const activeJobs = computed(() =>
    jobCards.value.filter((job) => job.applicationStage !== 'REJECTED'),
  )

  const recentJobs = computed(() =>
    [...activeJobs.value]
      .sort((a, b) => {
        const aNext = a.nextActionAt ? new Date(a.nextActionAt).getTime() : Number.POSITIVE_INFINITY
        const bNext = b.nextActionAt ? new Date(b.nextActionAt).getTime() : Number.POSITIVE_INFINITY
        if (aNext !== bNext) return aNext - bNext
        return STAGE_PRIORITY[b.applicationStage] - STAGE_PRIORITY[a.applicationStage]
      })
      .slice(0, 5),
  )

  const schedule = computed(() => {
    const current = Date.now()
    const end = current + 14 * 86_400_000
    return upcomingEvents.value
      .filter((ev) => {
        const at = new Date(ev.eventAt).getTime()
        return (
          ev.status === 'PENDING' &&
          Number.isFinite(at) &&
          at >= current - 86_400_000 &&
          at <= end
        )
      })
      .sort((a, b) => new Date(a.eventAt).getTime() - new Date(b.eventAt).getTime())
      .slice(0, 4)
  })

  const userName = computed(() => auth.user?.nickname || auth.user?.username || '求职者')
  const greeting = computed(() => greetingFor(now.value))
  const todayText = computed(() => formatToday(now.value))
  const currentAiMeta = computed(() => AI_STATUS_META[aiStatus.value])

  /**
   * 首页只提示「快用完」的场景：已用且剩余 <= 20% 才展示。
   * 全部展示会让首屏变成一张配额表，用户关心的是「还能不能用」，不是「用了多少」。
   */
  const quotaWarnings = computed(() =>
    aiQuota.value.filter(
      (q) =>
        q.limit > 0 &&
        q.used > 0 &&
        q.remaining !== null &&
        q.remaining <= Math.max(1, Math.floor(q.limit * 0.2)),
    ),
  )

  const pipelineSteps = computed<WorkspacePipelineStep[]>(() => [
    { key: 'resume', label: '简历', value: stats.resumeCount, path: '/resumes', icon: Document },
    {
      key: 'apply',
      label: '投递',
      value: stats.appliedCount,
      path: '/jobs?view=kanban',
      icon: Briefcase,
    },
    {
      key: 'interview',
      label: '面试',
      value: stats.interviewingCount,
      path: '/interviews',
      icon: Microphone,
    },
    { key: 'offer', label: 'Offer', value: stats.offerCount, path: '/offers', icon: Trophy },
  ])

  const conversionRate = computed(() => {
    const base = Math.max(stats.totalTracked, stats.appliedCount, 1)
    const passed = stats.interviewingCount + stats.offerCount
    return `${((passed / base) * 100).toFixed(1)}%`
  })

  function formatNext(iso: string | null): string {
    if (!iso) return '未安排'
    const date = new Date(iso)
    if (Number.isNaN(date.getTime())) return '未安排'

    const current = now.value
    const today = new Date(current.getFullYear(), current.getMonth(), current.getDate())
    const target = new Date(date.getFullYear(), date.getMonth(), date.getDate())
    const diffDays = Math.round((target.getTime() - today.getTime()) / 86_400_000)

    if (diffDays < 0) return '已逾期'
    if (diffDays === 0) return '今天'
    if (diffDays === 1) return '明天'
    return `${date.getMonth() + 1} 月 ${date.getDate()} 日`
  }

  function formatEventAt(iso: string): { date: string; time: string; today: boolean } {
    const date = new Date(iso)
    if (Number.isNaN(date.getTime())) return { date: '—', time: '', today: false }

    const current = now.value
    const today = new Date(current.getFullYear(), current.getMonth(), current.getDate())
    const target = new Date(date.getFullYear(), date.getMonth(), date.getDate())
    const diffDays = Math.round((target.getTime() - today.getTime()) / 86_400_000)

    const dateText =
      diffDays === 0 ? '今天' : diffDays === 1 ? '明天' : `${date.getMonth() + 1}/${date.getDate()}`

    return {
      date: dateText,
      time: `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`,
      today: diffDays === 0,
    }
  }

  function monogram(job: JobKanbanCardVO): string {
    return (job.companyName || job.title || '?').trim().charAt(0).toUpperCase()
  }

  function logoStyle(job: JobKanbanCardVO): Record<string, string> {
    const tone = companyTone(job.companyName || job.title || '?')
    return { backgroundColor: tone.bg, color: tone.fg }
  }

  async function loadDashboard(): Promise<void> {
    loading.value = true
    loadFailed.value = false

    /**
     * 每个请求单独 catch 并标记失败。
     *
     * ⚠️ 不能继续用 Promise.allSettled 静默吞掉：
     *    接口失败时 stats 保持 0，界面会显示「在投 0 个」，
     *    用户以为数据丢了，实际只是请求没成功。
     */
    let failed = false
    const guard = <T,>(task: Promise<T>, onSuccess: (value: T) => void): Promise<void> =>
      task
        .then((value) => onSuccess(value))
        .catch(() => {
          failed = true
        })

    const tasks: Promise<unknown>[] = [
      auth.can('app:resume:read')
        ? guard(resumeApi.page({ page: 1, pageSize: 1 }), (r) => {
            stats.resumeCount = r.total
          })
        : Promise.resolve(),
      auth.can('app:job:read')
        ? guard(Promise.all([jobApi.kanbanStats(), jobApi.kanban()]), ([r, columns]) => {
            stats.totalTracked = r.totalTracked
            stats.appliedCount = r.appliedCount
            stats.interviewingCount = r.interviewingCount
            stats.offerCount = r.offerCount
            stats.upcomingScheduleCount = r.upcomingScheduleCount
            jobCards.value = columns.flatMap((column) => column.cards)
          })
        : Promise.resolve(),
      auth.can('app:job:read')
        ? guard(
            calendarApi.list({
              from: new Date().toISOString().slice(0, 10),
              to: new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10),
            }),
            (events) => {
              upcomingEvents.value = events
            },
          )
        : Promise.resolve(),
      auth.can('app:interview:read')
        ? guard(interviewApi.mistakeStats(), (r) => {
            stats.totalAnswered = r.totalAnswered
            stats.weakCount = r.weakCount
            stats.masteredCount = r.masteredCount
            stats.averageScore = r.averageScore
          })
        : Promise.resolve(),
      auth.can('app:interview:read')
        ? guard(growthApi.trend(90), (r) => {
            growth.points = r.points
            growth.latestScore = r.latestScore
            growth.delta = r.delta
            growth.averageScore = r.averageScore
            growth.masteredCount = r.masteredCount
            growth.weakCount = r.weakCount
          })
        : Promise.resolve(),
      // AI 状态只是辅助信息：失败时显示「检测中」即可，不该让整页报数据错误
      systemApi
        .aiStatus()
        .then((r) => {
          aiStatus.value = r.status
        })
        .catch(() => {
          aiStatus.value = 'CHECKING'
        }),
      // 额度同样是辅助信息：拿不到就不展示，不要让首页变成错误页
      systemApi
        .aiQuota()
        .then((r) => {
          aiQuota.value = r ?? []
        })
        .catch(() => {
          aiQuota.value = []
        }),
    ]

    await Promise.all(tasks)
    loadFailed.value = failed
    loading.value = false
  }

  async function retryLoad(): Promise<void> {
    if (retrying.value) return
    retrying.value = true
    try {
      await loadDashboard()
    } finally {
      retrying.value = false
    }
  }

  onMounted(async () => {
    await loadDashboard()
  })

  const activeCount = computed(() => activeJobs.value.length)

  return {
    loading,
    loadFailed,
    retrying,
    stats,
    growth,
    recentJobs,
    activeCount,
    schedule,
    userName,
    greeting,
    todayText,
    currentAiMeta,
    quotaWarnings,
    pipelineSteps,
    conversionRate,
    formatNext,
    formatEventAt,
    monogram,
    logoStyle,
    retryLoad,
    JOB_EVENT_TYPE_LABELS,
  }
}