import { computed, ref } from 'vue'

import {
  BizError,
  type InterviewDetailVO,
  type InterviewReportVO,
} from '@mindforge/shared'

import { interviewApi } from '@/api/interview'
import { useSlowTask } from '@/composables/useSlowTask'
import { useAiTaskStore } from '@/stores/aiTask'

function fail(e: unknown, fallback: string): void {
  ElMessage.error(e instanceof BizError ? e.message : fallback)
}

export function useInterviewSession() {
  const loading = ref(false)
  const detail = ref<InterviewDetailVO | null>(null)
  const report = ref<InterviewReportVO | null>(null)
  const aiTaskStore = useAiTaskStore()

  /** 当前正在作答的题目下标 */
  const cursor = ref(0)
  const answerText = ref('')

  const activeInterviewId = computed(() => (detail.value?.id ? String(detail.value.id) : ''))

  /** 接管考卷生成后台任务 */
  const generateTaskRunning = computed(() => {
    const id = activeInterviewId.value
    if (!id) return false
    return aiTaskStore.getTask(`interview-generate:${id}`)?.status === 'running'
  })
  const generateTaskElapsed = computed(() => {
    const id = activeInterviewId.value
    if (!id) return 0
    return aiTaskStore.getTask(`interview-generate:${id}`)?.elapsed ?? 0
  })
  const generateTask = {
    running: generateTaskRunning,
    elapsed: generateTaskElapsed,
  }

  /** 单题作答提交仍使用局部秒表 */
  const answerTask = useSlowTask()

  /** 接管全景复盘报告生成后台任务 */
  const finishTaskRunning = computed(() => {
    const id = activeInterviewId.value
    if (!id) return false
    return aiTaskStore.getTask(`interview-finish:${id}`)?.status === 'running'
  })
  const finishTaskElapsed = computed(() => {
    const id = activeInterviewId.value
    if (!id) return 0
    return aiTaskStore.getTask(`interview-finish:${id}`)?.elapsed ?? 0
  })
  const finishTask = {
    running: finishTaskRunning,
    elapsed: finishTaskElapsed,
  }

  const questions = computed(() => detail.value?.questions ?? [])
  const current = computed(() => questions.value[cursor.value] ?? null)
  const answeredCount = computed(() => questions.value.filter((q) => q.answered).length)
  const allAnswered = computed(
    () => questions.value.length > 0 && answeredCount.value === questions.value.length,
  )

  /** 阶段：决定页面显示哪一块 */
  const stage = computed(() => {
    const d = detail.value
    if (!d) return loading.value ? 'loading' : 'failed'
    if (d.status === 'FINISHED') return 'report'
    if (d.questions.length === 0) return 'empty'
    if (d.status === 'CREATED') return 'ready'
    return 'answering'
  })

  const radarDims = computed(() => {
    const r = report.value
    if (!r) return [] as { name: string; value: number }[]
    const dims: { name: string; value: number }[] = []
    if (r.technicalScore != null) dims.push({ name: '技术深度', value: r.technicalScore })
    if (r.communicationScore != null) dims.push({ name: '沟通表达', value: r.communicationScore })
    if (r.problemSolvingScore != null) dims.push({ name: '问题解决', value: r.problemSolvingScore })
    if (r.engineeringScore != null) dims.push({ name: '工程规范', value: r.engineeringScore })
    if (r.jobFitScore != null) dims.push({ name: '岗位契合', value: r.jobFitScore })
    return dims
  })

  const canRenderRadar = computed(() => radarDims.value.length >= 3)

  async function loadReport(interviewId: string): Promise<void> {
    try {
      report.value = await interviewApi.report(interviewId)
    } catch {
      report.value = null
    }
  }

  async function load(interviewId: string): Promise<void> {
    loading.value = true
    try {
      detail.value = await interviewApi.detail(interviewId)
      const firstUnanswered = detail.value.questions.findIndex((q) => !q.answered)
      cursor.value = firstUnanswered >= 0 ? firstUnanswered : 0
      answerText.value = ''

      if (detail.value.status === 'FINISHED') await loadReport(interviewId)
    } catch (e) {
      fail(e, '加载面试失败')
    } finally {
      loading.value = false
    }
  }

  async function onGenerate(interviewId: string): Promise<void> {
    try {
      const res = await aiTaskStore.startTask({
        key: `interview-generate:${interviewId}`,
        title: `定制面试试卷（${detail.value?.title || '技术岗位'}）`,
        targetRoute: { path: `/interviews/${interviewId}` },
        category: 'interview',
        runner: () => interviewApi.generate(interviewId),
      })
      if (!res) return

      detail.value = res
      cursor.value = 0
      answerText.value = ''
      ElMessage.success(`题目已生成（共 ${res.questions.length} 道）`)
    } catch (e) {
      fail(e, '出题失败，可以重试（这个接口是幂等的）')
    }
  }

  async function onStart(interviewId: string): Promise<void> {
    try {
      detail.value = await interviewApi.start(interviewId)
      cursor.value = 0
      answerText.value = ''
    } catch (e) {
      fail(e, '开始面试失败')
    }
  }

  function goTo(i: number): void {
    if (i < 0 || i >= questions.value.length) return
    cursor.value = i
    answerText.value = ''
  }

  function onNext(): void {
    answerText.value = ''
    if (cursor.value < questions.value.length - 1) {
      cursor.value++
      return
    }
    ElMessage.success('都答完了，点右上角「结束并生成报告」')
  }

  async function onSubmitAnswer(interviewId: string): Promise<void> {
    const q = current.value
    if (!q) return

    const text = answerText.value.trim()
    if (!text) {
      ElMessage.warning('请先写点作答内容')
      return
    }

    const res = await answerTask
      .run(() =>
        interviewApi.answer(interviewId, {
          questionId: q.id,
          answer: text,
        }),
      )
      .catch((e) => {
        fail(e, '提交失败，答案没丢，可以再点一次')
        return undefined
      })
    if (!res) return

    const target = questions.value.find((x) => x.id === res.questionId)
    if (target) {
      target.answered = true
      target.score = res.score
      target.userAnswer = text
      target.aiAnalysis = res.analysis
    }
    if (detail.value) {
      detail.value.answeredCount = res.answeredCount
    }
    answerText.value = ''
    ElMessage.success('作答已提交')
  }

  async function onFinish(interviewId: string): Promise<void> {
    try {
      const res = await aiTaskStore.startTask({
        key: `interview-finish:${interviewId}`,
        title: `生成面试复盘评估报告（${detail.value?.title || '技术岗位'}）`,
        targetRoute: { path: `/interviews/${interviewId}` },
        category: 'interview',
        runner: () => interviewApi.finish(interviewId),
      })
      if (!res) return

      report.value = res
      if (detail.value) detail.value.status = 'FINISHED'
      ElMessage.success('报告已生成')
    } catch (e) {
      fail(e, '生成报告失败')
    }
  }

  async function onRemove(interviewId: string, onRemoved: () => void): Promise<void> {
    try {
      await ElMessageBox.confirm('确定删除这场面试？题目和报告会一起删掉。', '删除确认', {
        type: 'warning',
        confirmButtonText: '删除',
        cancelButtonText: '取消',
      })
    } catch {
      return
    }
    try {
      await interviewApi.remove(interviewId)
      onRemoved()
    } catch (e) {
      fail(e, '删除失败')
    }
  }

  function reset(): void {
    detail.value = null
    report.value = null
    cursor.value = 0
    answerText.value = ''
  }

  return {
    loading,
    detail,
    report,
    cursor,
    answerText,
    generateTask,
    answerTask,
    finishTask,
    questions,
    current,
    answeredCount,
    allAnswered,
    stage,
    radarDims,
    canRenderRadar,
    load,
    onGenerate,
    onStart,
    goTo,
    onNext,
    onSubmitAnswer,
    onFinish,
    onRemove,
    reset,
  }
}
