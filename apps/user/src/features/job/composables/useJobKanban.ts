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

export const STAGE_TONES: Record<JobApplicationStage, { bg: string; color: string; border: string }> = {
  WISHLIST: { bg: 'rgba(100, 116, 139, 0.1)', color: '#64748b', border: '#cbd5e1' },
  APPLIED: { bg: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', border: '#93c5fd' },
  SCREENING: { bg: 'rgba(234, 88, 12, 0.1)', color: '#ea580c', border: '#fdba74' },
  INTERVIEW_1: { bg: 'rgba(147, 51, 234, 0.1)', color: '#9333ea', border: '#d8b4fe' },
  INTERVIEW_2: { bg: 'rgba(126, 34, 206, 0.1)', color: '#7e22ce', border: '#c084fc' },
  HR: { bg: 'rgba(219, 39, 119, 0.1)', color: '#db2777', border: '#f472b6' },
  OFFER: { bg: 'rgba(22, 163, 74, 0.12)', color: '#16a34a', border: '#86efac' },
  REJECTED: { bg: 'rgba(156, 163, 175, 0.12)', color: '#9ca3af', border: '#d1d5db' },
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
