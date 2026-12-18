import { onMounted, ref, type Ref } from 'vue'
import {
  BizError,
  type JobApplicationStage,
  type JobKanbanCardVO,
  type JobKanbanColumnVO,
  type JobKanbanStatsVO,
} from '@mindforge/shared'
import { jobApi } from '@/api/job'

export const STAGE_OPTIONS: Array<{ label: string; value: JobApplicationStage }> = [
  { label: '心愿 / 待投递', value: 'WISHLIST' },
  { label: '已投递', value: 'APPLIED' },
  { label: '初筛 / 笔试', value: 'SCREENING' },
  { label: '技术一面', value: 'INTERVIEW_1' },
  { label: '技术二面 / 终面', value: 'INTERVIEW_2' },
  { label: 'HR 面 / 谈薪', value: 'HR' },
  { label: '已获 Offer', value: 'OFFER' },
  { label: '未通过 / 已归档', value: 'REJECTED' },
]

/** 阶段色阶：待投灰 → 已投蓝 → 初筛青 → 一面紫 → 二面靛 → HR 铜 → Offer 绿 */
export const STAGE_TONES: Record<JobApplicationStage, { bg: string; color: string; border: string }> = {
  WISHLIST: {
    bg: 'color-mix(in srgb, var(--mf-text-secondary) 10%, transparent)',
    color: 'var(--mf-text-secondary)',
    border: 'color-mix(in srgb, var(--mf-text-secondary) 30%, transparent)',
  },
  APPLIED: {
    bg: 'var(--mf-primary-subtle)',
    color: 'var(--mf-primary-text)',
    border: 'color-mix(in srgb, var(--mf-primary) 40%, transparent)',
  },
  SCREENING: {
    bg: 'var(--mf-info-subtle)',
    color: 'var(--mf-info-text)',
    border: 'color-mix(in srgb, var(--mf-info) 40%, transparent)',
  },
  INTERVIEW_1: {
    bg: 'var(--mf-ai-subtle)',
    color: 'var(--mf-ai-text)',
    border: 'color-mix(in srgb, var(--mf-ai) 40%, transparent)',
  },
  INTERVIEW_2: {
    bg: 'var(--mf-indigo-subtle)',
    color: 'var(--mf-indigo-text)',
    border: 'color-mix(in srgb, var(--mf-indigo) 40%, transparent)',
  },
  HR: {
    bg: 'var(--mf-accent-subtle)',
    color: 'var(--mf-accent-text)',
    border: 'color-mix(in srgb, var(--mf-accent) 40%, transparent)',
  },
  OFFER: {
    bg: 'var(--mf-success-subtle)',
    color: 'var(--mf-success-text)',
    border: 'color-mix(in srgb, var(--mf-success) 40%, transparent)',
  },
  REJECTED: {
    bg: 'var(--mf-bg-subtle)',
    color: 'var(--mf-text-tertiary)',
    border: 'var(--mf-border)',
  },
}

/** 公司头像色板：按公司名 hash 到 5 个低饱和色（蓝 / 青 / 紫 / 铜 / 绿） */
export const COMPANY_TONES: Array<{ bg: string; fg: string }> = [
  { bg: 'var(--mf-primary-subtle)', fg: 'var(--mf-primary-text)' },
  { bg: 'var(--mf-info-subtle)', fg: 'var(--mf-info-text)' },
  { bg: 'var(--mf-ai-subtle)', fg: 'var(--mf-ai-text)' },
  { bg: 'var(--mf-accent-subtle)', fg: 'var(--mf-accent-text)' },
  { bg: 'var(--mf-success-subtle)', fg: 'var(--mf-success-text)' },
]

export function companyTone(seed: string): { bg: string; fg: string } {
  let hash = 0
  for (const char of seed || '?') {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  }
  return COMPANY_TONES[hash % COMPANY_TONES.length]
}

export function useJobKanban(keywordRef?: Ref<string | undefined>) {
  const loading = ref(false)
  const columns = ref<JobKanbanColumnVO[]>([])
  const stats = ref<JobKanbanStatsVO>({
    totalTracked: 0,
    appliedCount: 0,
    interviewingCount: 0,
    offerCount: 0,
    upcomingScheduleCount: 0,
  })

  const crmDialogVisible = ref(false)
  const activeCard = ref<JobKanbanCardVO | null>(null)

  async function loadData(): Promise<void> {
    loading.value = true
    try {
      const [colsRes, statsRes] = await Promise.all([
        jobApi.kanban(keywordRef?.value?.trim() || undefined),
        jobApi.kanbanStats(),
      ])
      columns.value = colsRes
      stats.value = statsRes
    } catch (e) {
      ElMessage.error(e instanceof BizError ? e.message : '加载看板数据失败')
    } finally {
      loading.value = false
    }
  }

  async function onQuickStageChange(card: JobKanbanCardVO, nextStage: JobApplicationStage): Promise<void> {
    if (card.applicationStage === nextStage) return
    const oldStage = card.applicationStage
    card.applicationStage = nextStage

    try {
      await jobApi.updateStage(card.id, nextStage)
      ElMessage.success(`已移至「${STAGE_OPTIONS.find((s) => s.value === nextStage)?.label}」`)
      await loadData()
    } catch (e) {
      card.applicationStage = oldStage
      ElMessage.error(e instanceof BizError ? e.message : '更新状态失败')
    }
  }

  function openCrmDialog(card: JobKanbanCardVO): void {
    activeCard.value = card
    crmDialogVisible.value = true
  }

  onMounted(loadData)

  return {
    loading,
    columns,
    stats,
    crmDialogVisible,
    activeCard,
    loadData,
    onQuickStageChange,
    openCrmDialog,
  }
}
