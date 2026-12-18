<script setup lang="ts">
import {
  ArrowRight,
  Briefcase,
  Calendar,
  ChatDotRound,
  Collection,
  Document,
  MagicStick,
  Microphone,
  Plus,
  Trophy,
} from '@element-plus/icons-vue'
import { computed, onMounted, reactive, ref, type Component } from 'vue'
import { useRouter } from 'vue-router'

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
import AnimatedNumber from '@/components/AnimatedNumber.vue'
import { companyTone } from '@/features/job/composables/useJobKanban'
import { formatToday, greetingFor, useNow } from '@/composables/useNow'
import { useAuthStore } from '@/stores/auth'

import GrowthTrendChart from './workspace/GrowthTrendChart.vue'
import WorkspaceTodayActions from './workspace/WorkspaceTodayActions.vue'

const router = useRouter()
const auth = useAuthStore()
const now = useNow()

/* ========== 数据 ========== */

const aiStatus = ref<AiEngineStatus | 'CHECKING'>('CHECKING')
/** 今日 AI 额度（只展示有上限且已用过的场景，避免首屏塞 9 行） */
const aiQuota = ref<AiQuotaVO[]>([])
const loading = ref(true)
/** 概览类接口失败：不能把 0 当成真实数据展示 */
const loadFailed = ref(false)
const retrying = ref(false)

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

const activeJobs = computed(() =>
  jobCards.value.filter((job) => job.applicationStage !== 'REJECTED'),
)

/** 先按下一步时间，再按阶段排序；首页只展示最需要跟进的几条 */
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

/** 近 14 天待进行的日程，按时间正序 */
const schedule = computed(() => {
  const now = Date.now()
  const end = now + 14 * 86_400_000
  return upcomingEvents.value
    .filter((ev) => {
      const at = new Date(ev.eventAt).getTime()
      return ev.status === 'PENDING' && Number.isFinite(at) && at >= now - 86_400_000 && at <= end
    })
    .sort((a, b) => new Date(a.eventAt).getTime() - new Date(b.eventAt).getTime())
    .slice(0, 4)
})

/* ========== 文案与格式化 ========== */

const userName = computed(() => auth.user?.nickname || auth.user?.username || '求职者')

const greeting = computed(() => greetingFor(now.value))
const todayText = computed(() => formatToday(now.value))

const AI_STATUS_META: Record<
  AiEngineStatus | 'CHECKING',
  { tone: string; label: string; hint: string }
> = {
  CHECKING: { tone: 'neutral', label: '检测 AI 服务', hint: '正在确认模型连接' },
  READY: { tone: 'success', label: 'AI 已就绪', hint: '简历、面试与问答可用' },
  DEGRADED: { tone: 'warning', label: 'AI 未配置完成', hint: '部分生成功能不可用' },
  OFFLINE: { tone: 'danger', label: 'AI 暂不可用', hint: '模型服务连接失败' },
}

const currentAiMeta = computed(() => AI_STATUS_META[aiStatus.value])

/**
 * 首页只提示「快用完」的场景：已用且剩余 <= 20% 才展示。
 * 全部展示会让首屏变成一张配额表，用户关心的是「还能不能用」，不是「用了多少」。
 * 加 `used > 0` 是为了避免 limit=1 这类极小额度在用户一次都没用时就被判成「即将用完」。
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

const STAGE_TONE: Record<JobApplicationStage, string> = {
  WISHLIST: 'neutral',
  APPLIED: 'primary',
  SCREENING: 'cyan',
  INTERVIEW_1: 'purple',
  INTERVIEW_2: 'indigo',
  HR: 'accent',
  OFFER: 'success',
  REJECTED: 'neutral',
}

const pipelineSteps = computed(() => [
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

const quickLinks: Array<{ label: string; desc: string; path: string; icon: Component }> = [
  { label: '新建面试', desc: '按岗位和简历出题', path: '/interviews', icon: Microphone },
  { label: '导入邀约', desc: '识别时间并加入日历', path: '/jobs?view=calendar', icon: Calendar },
  { label: '知识库', desc: '面经与技术文档', path: '/knowledge', icon: Collection },
]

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

function go(path: string): void {
  void router.push(path)
}

function askAgent(): void {
  void router.push({ path: '/chat', query: { agent: '1' } })
}

/* ========== 加载 ========== */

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
</script>

<template>
  <div class="workspace-page">
    <div class="ws-shell">
      <header v-reveal="{ duration: 500 }" class="ws-head">
        <div class="ws-head__main">
          <div class="ws-head__eyebrow">
            <span>{{ todayText }}</span>
            <span class="ws-head__sep" />
            <span
              class="ws-status"
              :class="`ws-status--${currentAiMeta.tone}`"
              :title="currentAiMeta.hint"
            >
              <span class="ws-status__dot" />
              {{ currentAiMeta.label }}
            </span>
          </div>
          <h1 class="ws-title">{{ greeting }}，{{ userName }}</h1>
          <p class="ws-subtitle">
            今天有
            <strong>{{ stats.upcomingScheduleCount }}</strong>
            场面试安排，<strong>{{ stats.weakCount }}</strong>
            道错题待重练。
          </p>
        </div>

        <div class="ws-head__actions">
          <button type="button" class="ws-btn ws-btn--ghost" @click="go('/interviews')">
            <el-icon><Microphone /></el-icon>
            新建面试
          </button>
          <button type="button" class="ws-btn ws-btn--primary" @click="askAgent">
            <el-icon><MagicStick /></el-icon>
            问求职助手
          </button>
        </div>
      </header>

      <div v-if="loadFailed && !loading" class="ws-alert" role="status">
        <span class="ws-alert__body">
          <b>部分数据没有加载成功</b>
          <small>下面的 0 可能不是真实数据，请重试一次。</small>
        </span>
        <button type="button" class="ws-btn ws-btn--ghost" :disabled="retrying" @click="retryLoad">
          {{ retrying ? '重试中…' : '重新加载' }}
        </button>
      </div>

      <!-- 额度快用完才提示：正常状态下不打扰，用户不需要每天看到「还剩 148 次」 -->
      <div v-if="quotaWarnings.length" class="ws-quota" role="status">
        <span class="ws-quota__body">
          <b>今日 AI 额度即将用完</b>
          <small>
            <template v-for="(q, i) in quotaWarnings" :key="q.scene">
              <template v-if="i > 0"> · </template>
              {{ q.label }} 剩 {{ q.remaining }}/{{ q.limit }} 次
            </template>
            ，次日 0 点重置
          </small>
        </span>
      </div>

      <section v-reveal="{ delay: 80, duration: 540 }" class="ws-metrics" aria-label="求职概览">
        <button type="button" class="ws-metric ws-metric--apply" @click="go('/jobs?view=kanban')">
          <span class="ws-metric__label">在投职位</span>
          <span class="ws-metric__value">
            <AnimatedNumber :value="stats.appliedCount" />
          </span>
          <span class="ws-metric__foot">
            共追踪 {{ stats.totalTracked }} 个
            <el-icon><ArrowRight /></el-icon>
          </span>
        </button>

        <button type="button" class="ws-metric ws-metric--score" @click="go('/interviews')">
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

        <button type="button" class="ws-metric ws-metric--weak" @click="go('/interviews?view=mistakes')">
          <span class="ws-metric__label">待攻克</span>
          <span class="ws-metric__value">
            <AnimatedNumber :value="stats.weakCount" />
          </span>
          <span class="ws-metric__foot">
            从 {{ stats.totalAnswered }} 道已答题中归集
            <el-icon><ArrowRight /></el-icon>
          </span>
        </button>

        <button type="button" class="ws-metric ws-metric--offer" @click="go('/offers')">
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

      <div class="ws-layout">
        <div class="ws-main">
          <section v-reveal="{ delay: 140, duration: 540 }" class="ws-panel">
            <header class="ws-panel__head">
              <div class="ws-panel__title">
                <h2>正在推进</h2>
                <span>{{ activeJobs.length }}</span>
              </div>
              <button type="button" class="ws-text-link" @click="go('/jobs?view=kanban')">
                查看看板
                <el-icon><ArrowRight /></el-icon>
              </button>
            </header>

            <div v-if="loading" class="ws-rows">
              <div v-for="i in 3" :key="i" class="ws-row-skeleton" />
            </div>

            <div v-else-if="recentJobs.length" class="ws-rows">
              <button
                v-for="job in recentJobs"
                :key="job.id"
                type="button"
                class="ws-job"
                @click="go(`/jobs/${job.id}`)"
              >
                <span class="ws-job__logo" :style="logoStyle(job)">
                  {{ monogram(job) }}
                </span>
                <span class="ws-job__body">
                  <span class="ws-job__title">{{ job.title }}</span>
                  <span class="ws-job__meta">
                    {{ job.companyName || '未填写公司' }}
                    <template v-if="job.location"> · {{ job.location }}</template>
                  </span>
                </span>
                <span class="ws-tag" :class="`ws-tag--${STAGE_TONE[job.applicationStage]}`">
                  {{ STAGE_SHORT[job.applicationStage] }}
                </span>
                <span class="ws-job__next">{{ formatNext(job.nextActionAt) }}</span>
                <el-icon class="ws-job__arrow"><ArrowRight /></el-icon>
              </button>
            </div>

            <button v-else type="button" class="ws-empty" @click="go('/jobs')">
              <span class="ws-empty__icon"
                ><el-icon><Briefcase /></el-icon
              ></span>
              <span class="ws-empty__body">
                <span class="ws-empty__title">还没有目标职位</span>
                <span class="ws-empty__desc">添加一个岗位，首页会开始记录投递进度。</span>
              </span>
              <el-icon class="ws-empty__plus"><Plus /></el-icon>
            </button>
          </section>

          <section v-reveal="{ delay: 200, duration: 540 }" class="ws-panel">
            <header class="ws-panel__head">
              <div class="ws-panel__title">
                <h2>求职流程</h2>
                <span>从简历到 Offer</span>
              </div>
            </header>

            <div class="ws-pipeline">
              <button
                v-for="(step, index) in pipelineSteps"
                :key="step.key"
                type="button"
                class="ws-step"
                :class="`ws-step--${step.key}`"
                @click="go(step.path)"
              >
                <span class="ws-step__index">0{{ index + 1 }}</span>
                <el-icon class="ws-step__icon"><component :is="step.icon" /></el-icon>
                <span class="ws-step__value">{{ step.value }}</span>
                <span class="ws-step__label">{{ step.label }}</span>
              </button>
            </div>
          </section>

          <section v-reveal="{ delay: 260, duration: 540 }" class="ws-panel">
            <header class="ws-panel__head">
              <div class="ws-panel__title">
                <h2>能力趋势</h2>
                <span>近 90 天</span>
              </div>
              <button type="button" class="ws-text-link" @click="go('/interviews')">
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
        </div>

        <aside class="ws-side">
          <section v-reveal="{ delay: 180, duration: 540 }" class="ws-panel ws-panel--today">
            <WorkspaceTodayActions :stats="stats" :loading="loading" />
          </section>

          <section v-reveal="{ delay: 240, duration: 540 }" class="ws-panel">
            <header class="ws-panel__head">
              <div class="ws-panel__title">
                <h2>近期日程</h2>
                <span>14 天</span>
              </div>
              <button type="button" class="ws-text-link" @click="go('/jobs?view=calendar')">
                日历
                <el-icon><ArrowRight /></el-icon>
              </button>
            </header>

            <div v-if="loading" class="ws-schedule">
              <div v-for="i in 3" :key="i" class="ws-row-skeleton ws-row-skeleton--sm" />
            </div>

            <div v-else-if="schedule.length" class="ws-schedule">
              <button
                v-for="ev in schedule"
                :key="ev.id"
                type="button"
                class="ws-event"
                @click="go('/jobs?view=calendar')"
              >
                <span
                  class="ws-event__date"
                  :class="{ 'is-today': formatEventAt(ev.eventAt).today }"
                >
                  {{ formatEventAt(ev.eventAt).date }}
                </span>
                <span class="ws-event__body">
                  <span class="ws-event__title">{{ ev.title }}</span>
                  <span class="ws-event__meta">
                    {{ JOB_EVENT_TYPE_LABELS[ev.eventType] }}
                    <template v-if="ev.companyName"> · {{ ev.companyName }}</template>
                  </span>
                </span>
                <span class="ws-event__time">{{ formatEventAt(ev.eventAt).time }}</span>
              </button>
            </div>

            <button
              v-else
              type="button"
              class="ws-empty ws-empty--compact"
              @click="go('/jobs?view=calendar')"
            >
              <span class="ws-empty__body">
                <span class="ws-empty__title">近 14 天没有安排</span>
                <span class="ws-empty__desc">导入面试邀约，日程会自动出现在这里。</span>
              </span>
              <el-icon class="ws-empty__plus"><Plus /></el-icon>
            </button>
          </section>

          <section v-reveal="{ delay: 300, duration: 540 }" class="ws-panel">
            <header class="ws-panel__head">
              <div class="ws-panel__title">
                <h2>快捷入口</h2>
              </div>
            </header>

            <div class="ws-links">
              <button
                v-for="link in quickLinks"
                :key="link.label"
                type="button"
                class="ws-link"
                @click="go(link.path)"
              >
                <span class="ws-link__icon"
                  ><el-icon><component :is="link.icon" /></el-icon
                ></span>
                <span class="ws-link__body">
                  <span class="ws-link__title">{{ link.label }}</span>
                  <span class="ws-link__desc">{{ link.desc }}</span>
                </span>
                <el-icon class="ws-link__arrow"><ArrowRight /></el-icon>
              </button>
            </div>

            <button type="button" class="ws-agent" @click="askAgent">
              <el-icon><ChatDotRound /></el-icon>
              <span>让助手基于我的资料给出建议</span>
              <el-icon class="ws-agent__arrow"><ArrowRight /></el-icon>
            </button>
          </section>
        </aside>
      </div>
    </div>
  </div>
</template>

<style scoped>
.workspace-page {
  width: 100%;
  min-height: 100%;
}

.ws-shell {
  display: flex;
  flex-direction: column;
  gap: clamp(40px, 5vh, 60px);
  width: 100%;
  max-width: 1360px;
  margin: 0 auto;
  padding: clamp(36px, 5vh, 60px) clamp(24px, 4.4vw, 64px) clamp(72px, 10vh, 120px);
}

/* ---------- 页头 ---------- */
.ws-head {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-5);
  align-items: flex-end;
  justify-content: space-between;
}

.ws-head__main {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.ws-head__eyebrow {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  font-size: 14px;
  color: var(--mf-text-secondary);
}

.ws-head__sep {
  width: 1px;
  height: 11px;
  background: var(--mf-border);
}

.ws-status {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  font-weight: var(--mf-weight-medium);
}

.ws-status__dot {
  width: 6px;
  height: 6px;
  background: currentColor;
  border-radius: 50%;
}

.ws-status--success {
  color: var(--mf-success-text);
}

.ws-status--warning {
  color: var(--mf-warning-text);
}

.ws-status--danger {
  color: var(--mf-danger-text);
}

.ws-status--neutral {
  color: var(--mf-text-tertiary);
}

.ws-title {
  margin: 0;
  font-size: clamp(34px, 3.2vw, 46px);
  font-weight: var(--mf-weight-semibold);
  letter-spacing: -0.03em;
  line-height: 1.15;
  color: var(--mf-text-primary);
}

.ws-subtitle {
  margin: 0;
  font-size: 15.5px;
  line-height: 1.65;
  color: var(--mf-text-secondary);
}

.ws-subtitle strong {
  font-weight: var(--mf-weight-semibold);
  color: var(--mf-text-primary);
}

.ws-head__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-2);
}

.ws-btn {
  display: inline-flex;
  gap: 7px;
  align-items: center;
  height: 36px;
  padding: 0 15px;
  font-family: inherit;
  font-size: 13.5px;
  font-weight: var(--mf-weight-medium);
  cursor: pointer;
  border-radius: var(--mf-radius-md);
  transition:
    background-color var(--mf-duration-fast) var(--mf-ease-out),
    border-color var(--mf-duration-fast) var(--mf-ease-out),
    color var(--mf-duration-fast) var(--mf-ease-out);
}

.ws-btn--ghost {
  color: var(--mf-text-secondary);
  background: transparent;
  border: 1px solid var(--mf-border);
}

.ws-btn--ghost:hover {
  color: var(--mf-text-primary);
  background: var(--mf-bg-subtle);
}

.ws-btn--primary {
  color: var(--mf-text-inverse);
  background: var(--mf-text-primary);
  border: 1px solid transparent;
}

.ws-btn--primary:hover {
  background: color-mix(in srgb, var(--mf-text-primary) 86%, var(--mf-primary));
}

.ws-btn:disabled {
  cursor: progress;
  opacity: 0.6;
}

/* 数据没拉到时的提示条：不能让用户把 0 当成真实结果 */
.ws-alert {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
  background: var(--mf-warning-subtle);
  border: 1px solid color-mix(in srgb, var(--mf-warning) 32%, transparent);
  border-radius: var(--mf-radius-md);
}

.ws-alert__body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.ws-alert__body b {
  font-size: 14px;
  font-weight: var(--mf-weight-semibold);
  color: var(--mf-warning-text);
}

.ws-alert__body small {
  font-size: 13px;
  color: var(--mf-text-secondary);
}

/* ---------- AI 额度提示 ---------- */
.ws-quota {
  display: flex;
  align-items: center;
  padding: 12px 18px;
  background: color-mix(in srgb, var(--mf-primary) 8%, transparent);
  border: 1px solid color-mix(in srgb, var(--mf-primary) 24%, transparent);
  border-radius: var(--mf-radius-md);
}

.ws-quota__body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.ws-quota__body b {
  font-size: 14px;
  font-weight: var(--mf-weight-semibold);
  color: var(--mf-text-primary);
}

.ws-quota__body small {
  font-size: 13px;
  color: var(--mf-text-secondary);
}

/* ---------- 指标条 ---------- */
.ws-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  background: color-mix(in srgb, var(--mf-bg-surface) 68%, transparent);
  border: 1px solid var(--mf-border);
  border-radius: var(--mf-radius-lg);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 4%);
}

.ws-metric {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-start;
  padding: 26px 28px 24px;
  text-align: left;
  cursor: pointer;
  background-color: color-mix(in srgb, var(--ws-metric-tone, transparent) 4%, transparent);
  border: none;
  border-left: 1px solid var(--mf-border-soft);
  transition: background-color var(--mf-duration-fast) var(--mf-ease-out);
}

.ws-metric--apply {
  --ws-metric-tone: var(--mf-primary);
}

.ws-metric--score {
  --ws-metric-tone: var(--mf-ai);
}

.ws-metric--weak {
  --ws-metric-tone: var(--mf-accent);
}

.ws-metric--offer {
  --ws-metric-tone: var(--mf-success);
}

.ws-metric:first-child {
  border-left: none;
}

.ws-metric:hover {
  background-color: color-mix(in srgb, var(--ws-metric-tone, var(--mf-text-primary)) 8%, transparent);
}

.ws-metric__label {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  font-size: 14px;
  color: var(--mf-text-secondary);
}

.ws-metric__label::before {
  width: 6px;
  height: 6px;
  content: '';
  background: var(--ws-metric-tone, var(--mf-text-tertiary));
  border-radius: 50%;
}

.ws-metric__value {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 40px;
  font-weight: var(--mf-weight-semibold);
  font-variant-numeric: tabular-nums;
  line-height: 1.1;
  letter-spacing: -0.03em;
  color: var(--mf-text-primary);
}

.ws-metric__foot {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  font-size: 13.5px;
  color: var(--mf-text-secondary);
}

.ws-metric:hover .ws-metric__foot {
  color: var(--mf-text-secondary);
}

/* ---------- 主网格 ---------- */
.ws-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 360px;
  gap: clamp(40px, 4.4vw, 64px);
  align-items: start;
}

.ws-main,
.ws-side {
  display: flex;
  flex-direction: column;
  gap: clamp(36px, 4.4vh, 52px);
  min-width: 0;
}

.ws-panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: clamp(22px, 2vw, 30px);
  background: color-mix(in srgb, var(--mf-bg-surface) 54%, transparent);
  border: 1px solid var(--mf-border-soft);
  border-radius: var(--mf-radius-lg);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 4%);
}

/* 今日行动是整页唯一的暖色块：左侧熔铜强调条 + 极淡暖底 */
.ws-panel--today {
  background:
    linear-gradient(90deg, var(--mf-accent-subtle), transparent 42%),
    color-mix(in srgb, var(--mf-bg-surface) 54%, transparent);
  border-left: 3px solid var(--mf-accent);
}

.ws-panel__head {
  display: flex;
  gap: var(--mf-space-3);
  align-items: baseline;
  justify-content: space-between;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--mf-border);
}

.ws-panel__title {
  display: flex;
  gap: 10px;
  align-items: baseline;
  min-width: 0;
}

.ws-panel__title h2 {
  margin: 0;
  font-size: 17px;
  font-weight: var(--mf-weight-semibold);
  color: var(--mf-text-primary);
}

.ws-panel__title span {
  font-size: 13.5px;
  color: var(--mf-text-secondary);
}

.ws-text-link {
  display: inline-flex;
  flex: none;
  gap: 4px;
  align-items: center;
  padding: 0;
  font-family: inherit;
  font-size: 13.5px;
  color: var(--mf-text-secondary);
  cursor: pointer;
  background: none;
  border: none;
  transition: color var(--mf-duration-fast) var(--mf-ease-out);
}

.ws-text-link:hover {
  color: var(--mf-text-primary);
}

/* ---------- 职位列表 ---------- */
.ws-rows,
.ws-schedule,
.ws-links {
  display: flex;
  flex-direction: column;
}

.ws-job,
.ws-event,
.ws-link {
  display: flex;
  gap: 14px;
  align-items: center;
  width: 100%;
  padding: 17px 8px;
  text-align: left;
  cursor: pointer;
  background: transparent;
  border: none;
  border-bottom: 1px solid var(--mf-border-soft);
  transition: background-color var(--mf-duration-fast) var(--mf-ease-out);
}

.ws-job:last-child,
.ws-event:last-child,
.ws-link:last-child {
  border-bottom: none;
}

.ws-job:hover,
.ws-event:hover,
.ws-link:hover {
  background: color-mix(in srgb, var(--mf-text-primary) 3.5%, transparent);
}

.ws-job__logo {
  display: grid;
  flex: none;
  place-items: center;
  width: 34px;
  height: 34px;
  font-size: 13.5px;
  font-weight: var(--mf-weight-semibold);
  color: var(--mf-text-secondary);
  background: var(--mf-bg-subtle);
  border: 1px solid var(--mf-border-soft);
  border-radius: var(--mf-radius-sm);
}

.ws-job__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.ws-job__title {
  overflow: hidden;
  font-size: 15.5px;
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-primary);
  white-space: nowrap;
  text-overflow: ellipsis;
}

.ws-job__meta {
  overflow: hidden;
  font-size: 13.5px;
  color: var(--mf-text-secondary);
  white-space: nowrap;
  text-overflow: ellipsis;
}

.ws-tag {
  display: inline-flex;
  flex: none;
  align-items: center;
  padding: 2px 10px;
  font-size: 12.5px;
  font-weight: var(--mf-weight-medium);
  line-height: 20px;
  white-space: nowrap;
  border: 1px solid transparent;
  border-radius: var(--mf-radius-pill);
}

.ws-tag--neutral {
  color: var(--mf-text-secondary);
  background: var(--mf-bg-subtle);
  border-color: var(--mf-border-soft);
}

.ws-tag--primary {
  color: var(--mf-primary-text);
  background: var(--mf-primary-subtle);
}

.ws-tag--cyan {
  color: var(--mf-info-text);
  background: var(--mf-info-subtle);
}

.ws-tag--purple {
  color: var(--mf-ai-text);
  background: var(--mf-ai-subtle);
}

.ws-tag--indigo {
  color: var(--mf-indigo-text);
  background: var(--mf-indigo-subtle);
}

.ws-tag--accent {
  color: var(--mf-accent-text);
  background: var(--mf-accent-subtle);
}

.ws-tag--success {
  color: var(--mf-success-text);
  background: var(--mf-success-subtle);
}

.ws-job__next {
  flex: none;
  min-width: 62px;
  font-size: 13.5px;
  color: var(--mf-text-secondary);
  text-align: right;
}

.ws-job__arrow,
.ws-link__arrow {
  flex: none;
  color: var(--mf-text-tertiary);
  opacity: 0;
  transition:
    opacity var(--mf-duration-fast) var(--mf-ease-out),
    transform var(--mf-duration-fast) var(--mf-ease-out);
}

.ws-job:hover .ws-job__arrow,
.ws-link:hover .ws-link__arrow {
  opacity: 1;
  transform: translateX(2px);
}

/* ---------- 空状态 ---------- */
.ws-empty {
  display: flex;
  gap: var(--mf-space-3);
  align-items: center;
  width: 100%;
  padding: 20px 8px;
  text-align: left;
  cursor: pointer;
  background: transparent;
  border: none;
  border-bottom: 1px solid var(--mf-border-soft);
  transition: background-color var(--mf-duration-fast) var(--mf-ease-out);
}

.ws-empty:hover {
  background: color-mix(in srgb, var(--mf-text-primary) 3.5%, transparent);
}

.ws-empty--compact {
  padding: 12px 8px;
  border-bottom: none;
}

.ws-empty__icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 34px;
  height: 34px;
  font-size: 16px;
  color: var(--mf-text-tertiary);
  background: var(--mf-bg-subtle);
  border-radius: var(--mf-radius-sm);
}

.ws-empty__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.ws-empty__title {
  font-size: 15px;
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-primary);
}

.ws-empty__desc {
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--mf-text-tertiary);
}

.ws-empty__plus {
  flex: none;
  color: var(--mf-text-tertiary);
}

/* ---------- 流程 ---------- */
.ws-pipeline {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.ws-step {
  display: flex;
  flex-direction: column;
  gap: 4px;
  align-items: flex-start;
  padding: 24px 18px 22px;
  text-align: left;
  cursor: pointer;
  background: transparent;
  border: none;
  border-left: 1px solid var(--mf-border-soft);
  transition: background-color var(--mf-duration-fast) var(--mf-ease-out);
}

.ws-step:first-child {
  padding-left: 8px;
  border-left: none;
}

.ws-step:hover {
  background: color-mix(in srgb, var(--mf-text-primary) 3%, transparent);
}

.ws-step--resume {
  --ws-step-tone: var(--mf-primary);
}

.ws-step--apply {
  --ws-step-tone: var(--mf-indigo);
}

.ws-step--interview {
  --ws-step-tone: var(--mf-ai);
}

.ws-step--offer {
  --ws-step-tone: var(--mf-success);
}

.ws-step__index {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  font-weight: var(--mf-weight-semibold);
  color: var(--ws-step-tone, var(--mf-text-tertiary));
}

.ws-step__icon {
  margin: 4px 0 2px;
  font-size: 19px;
  color: var(--ws-step-tone, var(--mf-text-tertiary));
}

.ws-step__value {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 30px;
  font-weight: var(--mf-weight-semibold);
  line-height: 1.1;
  color: var(--mf-text-primary);
}

.ws-step__label {
  font-size: 13.5px;
  color: var(--mf-text-secondary);
}

/* ---------- 日程 ---------- */
.ws-event__date {
  display: grid;
  flex: none;
  place-items: center;
  width: 52px;
  height: 34px;
  font-size: 13.5px;
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-secondary);
  background: var(--mf-bg-subtle);
  border-radius: var(--mf-radius-sm);
}

.ws-event__date.is-today {
  color: var(--mf-primary-text);
  background: var(--mf-primary-subtle);
}

.ws-event__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.ws-event__title {
  overflow: hidden;
  font-size: 15px;
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-primary);
  white-space: nowrap;
  text-overflow: ellipsis;
}

.ws-event__meta {
  overflow: hidden;
  font-size: 13px;
  color: var(--mf-text-secondary);
  white-space: nowrap;
  text-overflow: ellipsis;
}

.ws-event__time {
  flex: none;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 13.5px;
  color: var(--mf-text-secondary);
}

/* ---------- 快捷入口 ---------- */
.ws-link {
  padding: 15px 8px;
}

.ws-link__icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 34px;
  height: 34px;
  font-size: 16px;
  color: var(--mf-text-tertiary);
  background: var(--mf-bg-subtle);
  border-radius: var(--mf-radius-sm);
}

.ws-link__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.ws-link__title {
  font-size: 14.5px;
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-primary);
}

.ws-link__desc {
  overflow: hidden;
  font-size: 13px;
  color: var(--mf-text-secondary);
  white-space: nowrap;
  text-overflow: ellipsis;
}

.ws-agent {
  display: flex;
  gap: 8px;
  align-items: center;
  width: 100%;
  margin-top: var(--mf-space-2);
  padding: 14px 16px;
  font-family: inherit;
  font-size: 14px;
  color: var(--mf-text-secondary);
  text-align: left;
  cursor: pointer;
  background: var(--mf-bg-subtle);
  border: 1px solid var(--mf-border-soft);
  border-radius: var(--mf-radius-md);
  transition:
    color var(--mf-duration-fast) var(--mf-ease-out),
    border-color var(--mf-duration-fast) var(--mf-ease-out);
}

.ws-agent span {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.ws-agent:hover {
  color: var(--mf-text-primary);
  border-color: var(--mf-border-strong);
}

.ws-agent__arrow {
  flex: none;
  color: var(--mf-text-tertiary);
}

/* ---------- 骨架 ---------- */
.ws-row-skeleton {
  height: 54px;
  margin: 2px 0;
  background: var(--mf-bg-subtle);
  border-radius: var(--mf-radius-sm);
  animation: ws-pulse 1.4s ease-in-out infinite;
}

.ws-row-skeleton--sm {
  height: 48px;
}

@keyframes ws-pulse {
  0%,
  100% {
    opacity: 0.5;
  }
  50% {
    opacity: 1;
  }
}

/* ---------- 响应式 ---------- */
@media (width <= 1080px) {
  .ws-layout {
    grid-template-columns: minmax(0, 1fr) 280px;
    gap: var(--mf-space-6);
  }
}

@media (width <= 900px) {
  .ws-layout {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--mf-space-7);
  }

  .ws-side {
    gap: var(--mf-space-6);
  }

  .ws-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .ws-metric:nth-child(3) {
    border-left: none;
    border-top: 1px solid var(--mf-border-soft);
  }

  .ws-metric:nth-child(4) {
    border-top: 1px solid var(--mf-border-soft);
  }

  .ws-metric:nth-child(3),
  .ws-metric:nth-child(4) {
    padding-bottom: 16px;
  }
}

@media (width <= 640px) {
  .ws-shell {
    gap: var(--mf-space-6);
    padding: var(--mf-space-5) var(--mf-space-4) var(--mf-space-8);
  }

  .ws-head {
    align-items: flex-start;
  }

  .ws-head__actions {
    width: 100%;
  }

  .ws-btn {
    flex: 1;
    justify-content: center;
  }

  .ws-metric {
    padding: 14px 14px 13px;
  }

  .ws-metric__value {
    font-size: 24px;
  }

  .ws-job {
    display: grid;
    grid-template-columns: 30px minmax(0, 1fr) auto;
    gap: 10px;
  }

  .ws-job__next {
    display: none;
  }

  .ws-job__arrow {
    display: none;
  }

  .ws-pipeline {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .ws-step:nth-child(3) {
    padding-left: 8px;
    border-left: none;
    border-top: 1px solid var(--mf-border-soft);
  }

  .ws-step:nth-child(4) {
    border-top: 1px solid var(--mf-border-soft);
  }
}

@media (width <= 480px) {
  .ws-title {
    font-size: 25px;
  }

  .ws-panel__head {
    flex-wrap: wrap;
    gap: 6px;
  }
}
</style>
