import { computed, onMounted, reactive, ref } from 'vue'
import {
  BizError,
  type InterviewDifficulty,
  type InterviewMistakeStatsVO,
  type InterviewMistakeVO,
  type MistakeMasteryStatus,
  type QuestionType,
} from '@mindforge/shared'
import { interviewApi } from '@/api/interview'

export function useMistakePractice(emit?: (event: 'statsLoaded', stats: InterviewMistakeStatsVO) => void) {
  const loading = ref(false)
  const stats = ref<InterviewMistakeStatsVO>({
    totalAnswered: 0,
    weakCount: 0,
    masteredCount: 0,
    averageScore: null,
  })
  const rows = ref<InterviewMistakeVO[]>([])
  const total = ref(0)

  const query = reactive<{
    page: number
    pageSize: number
    masteryStatus: MistakeMasteryStatus
    questionType?: QuestionType
    difficulty?: InterviewDifficulty
    keyword: string
  }>({
    page: 1,
    pageSize: 10,
    masteryStatus: 'WEAK',
    questionType: undefined,
    difficulty: undefined,
    keyword: '',
  })

  const revealedIds = ref<Set<string>>(new Set())
  const practiceVisible = ref(false)
  const practicingItem = ref<InterviewMistakeVO | null>(null)
  const practiceAnswer = ref('')
  const practiceSubmitting = ref(false)

  function fail(e: unknown, fallback: string): void {
    ElMessage.error(e instanceof BizError ? e.message : fallback)
  }

  async function loadStats(): Promise<void> {
    try {
      const res = await interviewApi.mistakeStats()
      stats.value = res
      emit?.('statsLoaded', res)
    } catch {
      // 静默
    }
  }

  async function loadList(): Promise<void> {
    loading.value = true
    try {
      const res = await interviewApi.pageMistakes({
        page: query.page,
        pageSize: query.pageSize,
        masteryStatus: query.masteryStatus,
        questionType: query.questionType,
        difficulty: query.difficulty,
        keyword: query.keyword.trim() || undefined,
      })
      rows.value = res.records
      total.value = res.total
    } catch (e) {
      fail(e, '加载错题本失败')
    } finally {
      loading.value = false
    }
  }

  async function refreshAll(): Promise<void> {
    await Promise.all([loadStats(), loadList()])
  }

  function onSwitchMastery(status: MistakeMasteryStatus): void {
    query.masteryStatus = status
    query.page = 1
    void loadList()
  }

  function onSearch(): void {
    query.page = 1
    void loadList()
  }

  function toggleReveal(questionId: string): void {
    const next = new Set(revealedIds.value)
    if (next.has(questionId)) next.delete(questionId)
    else next.add(questionId)
    revealedIds.value = next
  }

  function openPractice(item: InterviewMistakeVO): void {
    practicingItem.value = item
    practiceAnswer.value = item.userAnswer ?? ''
    practiceVisible.value = true
  }

  async function submitPractice(): Promise<void> {
    const item = practicingItem.value
    if (!item) return
    const trimmed = practiceAnswer.value.trim()
    if (!trimmed) {
      ElMessage.warning('请先填写重练回答内容')
      return
    }

    practiceSubmitting.value = true
    try {
      const updated = await interviewApi.practiceQuestion(item.questionId, {
        answer: trimmed,
      })
      const prevScore = item.score ?? 0
      const newScore = updated.score ?? 0
      if (updated.mastered && !item.mastered) {
        ElMessage.success(`恭喜攻克该题！得分从 ${prevScore} 分提升至 ${newScore} 分`)
      } else {
        ElMessage.success(`重练评分完成：最新得分 ${newScore} 分`)
      }
      practiceVisible.value = false
      const nextRevealed = new Set(revealedIds.value)
      nextRevealed.add(item.questionId)
      revealedIds.value = nextRevealed
      await refreshAll()
    } catch (e) {
      fail(e, '重练评分失败，请稍后重试')
    } finally {
      practiceSubmitting.value = false
    }
  }

  const emptyText = computed(() => {
    if (query.masteryStatus === 'WEAK') {
      return stats.value.totalAnswered > 0
        ? '太棒了！当前筛选条件下没有低于 75 分的薄弱题目'
        : '暂无错题记录（完成并结束模拟面试后，低分与漏答题目会自动归集到这里）'
    }
    if (query.masteryStatus === 'MASTERED') {
      return '暂无已掌握（≥75分）的题目，快去重练攻克薄弱项吧'
    }
    return '暂无已作答的面试题目'
  })

  onMounted(refreshAll)

  return {
    loading,
    stats,
    rows,
    total,
    query,
    revealedIds,
    practiceVisible,
    practicingItem,
    practiceAnswer,
    practiceSubmitting,
    emptyText,
    loadStats,
    loadList,
    refreshAll,
    onSwitchMastery,
    onSearch,
    toggleReveal,
    openPractice,
    submitPractice,
  }
}
