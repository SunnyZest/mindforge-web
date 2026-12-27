import { defineComponent, h } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  BizError,
  type InterviewDetailVO,
  type InterviewQuestionVO,
  type InterviewReportVO,
} from '@mindforge/shared'

import { elMessage, elMessageBox } from '@/test/helpers'

const { interviewApi, aiTaskApi } = vi.hoisted(() => ({
  interviewApi: {
    detail: vi.fn(),
    generate: vi.fn(),
    start: vi.fn(),
    answer: vi.fn(),
    finish: vi.fn(),
    report: vi.fn(),
    remove: vi.fn(),
  },
  aiTaskApi: {
    getActiveTasks: vi.fn(),
    createTask: vi.fn(),
    updateTask: vi.fn(),
    deleteTask: vi.fn(),
  },
}))

vi.mock('@/api/interview', () => ({ interviewApi }))
vi.mock('@/api/aiTask', () => ({ aiTaskApi }))

import { useInterviewSession } from './useInterviewSession'

function makeQuestion(id: string, overrides: Partial<InterviewQuestionVO> = {}): InterviewQuestionVO {
  return {
    id,
    questionNo: 1,
    questionType: 'TECHNICAL',
    question: `题干 ${id}`,
    difficulty: 'MEDIUM',
    answered: false,
    userAnswer: null,
    score: null,
    aiAnalysis: null,
    answeredAt: null,
    expectedPoints: [],
    ...overrides,
  }
}

function makeDetail(overrides: Partial<InterviewDetailVO> = {}): InterviewDetailVO {
  return {
    id: 'itv-1',
    title: 'Java 后端一面',
    interviewType: 'TECHNICAL',
    difficulty: 'MEDIUM',
    status: 'CREATED',
    questionCount: 2,
    answeredCount: 0,
    resumeId: null,
    jobId: null,
    startedAt: null,
    finishedAt: null,
    createdAt: null,
    questions: [makeQuestion('q1'), makeQuestion('q2')],
    ...overrides,
  }
}

function makeReport(overrides: Partial<InterviewReportVO> = {}): InterviewReportVO {
  return {
    id: 'rep-1',
    interviewId: 'itv-1',
    overallScore: 76,
    technicalScore: 80,
    communicationScore: 70,
    problemSolvingScore: 72,
    engineeringScore: 68,
    jobFitScore: 75,
    strengths: [],
    weaknesses: [],
    ...overrides,
  } as InterviewReportVO
}

/** 在真实组件作用域里跑：useSlowTask / onUnmounted 需要组件实例 */
function mountSession() {
  let session!: ReturnType<typeof useInterviewSession>
  const wrapper = mount(
    defineComponent({
      setup() {
        session = useInterviewSession()
        return () => h('div')
      },
    }),
  )
  return { session, wrapper }
}

describe('useInterviewSession', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    aiTaskApi.createTask.mockResolvedValue({ id: 'task-row-1' })
    aiTaskApi.updateTask.mockResolvedValue(undefined)
    aiTaskApi.deleteTask.mockResolvedValue(undefined)
    interviewApi.detail.mockResolvedValue(makeDetail())
    interviewApi.report.mockResolvedValue(makeReport())
  })

  describe('load 与阶段（stage）', () => {
    it('stage 由详情与状态决定：无详情失败/加载中、结束出报告、无题空态、未开始 ready、作答中', () => {
      const { session } = mountSession()

      expect(session.stage.value).toBe('failed')
      session.loading.value = true
      expect(session.stage.value).toBe('loading')
      session.loading.value = false

      session.detail.value = makeDetail({ status: 'FINISHED' })
      expect(session.stage.value).toBe('report')

      session.detail.value = makeDetail({ status: 'CREATED', questions: [] })
      expect(session.stage.value).toBe('empty')

      session.detail.value = makeDetail({ status: 'CREATED', questions: [makeQuestion('q1')] })
      expect(session.stage.value).toBe('ready')

      session.detail.value = makeDetail({ status: 'IN_PROGRESS', questions: [makeQuestion('q1')] })
      expect(session.stage.value).toBe('answering')
    })

    it('load：定位到第一道未答题，重置输入；作答计数与是否全部答完随之计算', async () => {
      interviewApi.detail.mockResolvedValueOnce(
        makeDetail({
          status: 'IN_PROGRESS',
          questions: [
            makeQuestion('q1', { answered: true, questionNo: 1 }),
            makeQuestion('q2', { questionNo: 2 }),
            makeQuestion('q3', { questionNo: 3 }),
          ],
          answeredCount: 1,
        }),
      )
      const { session } = mountSession()
      session.answerText.value = '旧的草稿'

      await session.load('itv-1')

      expect(interviewApi.detail).toHaveBeenCalledWith('itv-1')
      expect(session.loading.value).toBe(false)
      expect(session.cursor.value).toBe(1)
      expect(session.current.value?.id).toBe('q2')
      expect(session.answerText.value).toBe('')
      expect(session.answeredCount.value).toBe(1)
      expect(session.allAnswered.value).toBe(false)
    })

    it('load：全部已答时游标回到 0，allAnswered=true', async () => {
      interviewApi.detail.mockResolvedValueOnce(
        makeDetail({
          status: 'IN_PROGRESS',
          questions: [makeQuestion('q1', { answered: true }), makeQuestion('q2', { answered: true })],
        }),
      )
      const { session } = mountSession()

      await session.load('itv-1')

      expect(session.cursor.value).toBe(0)
      expect(session.allAnswered.value).toBe(true)
    })

    it('load：已结束的面试自动拉报告；报告失败静默置空，不影响详情', async () => {
      interviewApi.detail.mockResolvedValueOnce(makeDetail({ status: 'FINISHED' }))
      interviewApi.report.mockResolvedValueOnce(makeReport({ overallScore: 81 }))
      const { session } = mountSession()

      await session.load('itv-1')
      expect(interviewApi.report).toHaveBeenCalledWith('itv-1')
      expect(session.report.value?.overallScore).toBe(81)

      interviewApi.detail.mockResolvedValueOnce(makeDetail({ status: 'FINISHED' }))
      interviewApi.report.mockRejectedValueOnce(new Error('boom'))
      await session.load('itv-1')
      expect(session.report.value).toBeNull()
      expect(elMessage.error).not.toHaveBeenCalled()
    })

    it('load：接口失败提示后端消息并复位 loading', async () => {
      interviewApi.detail.mockRejectedValueOnce(new BizError(40401, '面试不存在'))
      const { session } = mountSession()

      await session.load('itv-x')

      expect(elMessage.error).toHaveBeenCalledWith('面试不存在')
      expect(session.loading.value).toBe(false)
      expect(session.stage.value).toBe('failed')
    })
  })

  describe('作答与切题', () => {
    it('提交作答：空答案本地拦截；成功后回填题目、计数并清空输入', async () => {
      interviewApi.answer.mockResolvedValueOnce({
        questionId: 'q1',
        questionNo: 1,
        score: 82,
        analysis: null,
        nextQuestion: null,
        answeredCount: 1,
        totalCount: 2,
        allAnswered: false,
      })
      const { session } = mountSession()
      session.detail.value = makeDetail({ status: 'IN_PROGRESS' })

      session.answerText.value = '   '
      await session.onSubmitAnswer('itv-1')
      expect(elMessage.warning).toHaveBeenCalledWith('请先写点作答内容')
      expect(interviewApi.answer).not.toHaveBeenCalled()

      elMessage.warning.mockClear()
      session.answerText.value = '  先加 Redis 缓存，再异步落库  '
      await session.onSubmitAnswer('itv-1')

      expect(interviewApi.answer).toHaveBeenCalledWith('itv-1', {
        questionId: 'q1',
        answer: '先加 Redis 缓存，再异步落库',
      })
      const q1 = session.questions.value[0]
      expect(q1).toMatchObject({
        answered: true,
        score: 82,
        userAnswer: '先加 Redis 缓存，再异步落库',
      })
      expect(session.detail.value?.answeredCount).toBe(1)
      expect(session.answerText.value).toBe('')
      expect(elMessage.success).toHaveBeenCalledWith('作答已提交')
    })

    it('提交作答失败：保留输入不清空，按错误类型给提示', async () => {
      interviewApi.answer.mockRejectedValueOnce(new BizError(50001, 'AI 评分超时'))
      const { session } = mountSession()
      session.detail.value = makeDetail({ status: 'IN_PROGRESS' })
      session.answerText.value = '我的回答'

      await session.onSubmitAnswer('itv-1')

      expect(elMessage.error).toHaveBeenCalledWith('AI 评分超时')
      expect(session.answerText.value).toBe('我的回答')
      expect(session.questions.value[0].answered).toBe(false)

      interviewApi.answer.mockRejectedValueOnce(new Error('network'))
      await session.onSubmitAnswer('itv-1')
      expect(elMessage.error).toHaveBeenCalledWith('提交失败，答案没丢，可以再点一次')
    })

    it('goTo 越界忽略；onNext 清空输入并前进，最后一题给出结束提示', () => {
      const { session } = mountSession()
      session.detail.value = makeDetail({
        status: 'IN_PROGRESS',
        questions: [makeQuestion('q1'), makeQuestion('q2'), makeQuestion('q3')],
      })
      session.answerText.value = '草稿'

      session.goTo(-1)
      session.goTo(3)
      expect(session.cursor.value).toBe(0)

      session.onNext()
      expect(session.cursor.value).toBe(1)
      expect(session.answerText.value).toBe('')

      session.goTo(2)
      session.answerText.value = '最后一题'
      session.onNext()
      expect(session.cursor.value).toBe(2)
      expect(elMessage.success).toHaveBeenCalledWith('都答完了，点右上角「结束并生成报告」')
    })
  })

  describe('出题 / 开始 / 交卷（接入 aiTask 后台任务）', () => {
    it('onGenerate：任务登记为 interview-generate:<id>，运行中可观测，完成后写入试卷并提示题数', async () => {
      let release!: (v: InterviewDetailVO) => void
      interviewApi.generate.mockReturnValueOnce(
        new Promise<InterviewDetailVO>((resolve) => {
          release = resolve
        }),
      )
      const { session } = mountSession()
      session.detail.value = makeDetail({ status: 'CREATED', questions: [] })

      const pending = session.onGenerate('itv-1')
      expect(session.generateTask.running.value).toBe(true)
      expect(session.generateTask.elapsed.value).toBe(0)
      expect(aiTaskApi.createTask).toHaveBeenCalledWith(
        expect.objectContaining({
          taskKey: 'interview-generate:itv-1',
          taskType: 'interview',
          title: '定制面试试卷（Java 后端一面）',
        }),
      )

      const generated = makeDetail({
        status: 'CREATED',
        questions: [makeQuestion('q1'), makeQuestion('q2')],
      })
      release(generated)
      await pending

      expect(session.generateTask.running.value).toBe(false)
      expect(session.detail.value).toEqual(generated)
      expect(session.cursor.value).toBe(0)
      expect(elMessage.success).toHaveBeenCalledWith('题目已生成（共 2 道）')
      expect(aiTaskApi.updateTask).toHaveBeenCalledWith(
        'task-row-1',
        expect.objectContaining({ status: 'SUCCESS' }),
      )
    })

    it('onGenerate 失败：可重试提示，任务记为 FAILED', async () => {
      interviewApi.generate.mockRejectedValueOnce(new BizError(50001, '模型繁忙'))
      const { session } = mountSession()
      session.detail.value = makeDetail({ status: 'CREATED' })

      await session.onGenerate('itv-1')

      expect(elMessage.error).toHaveBeenCalledWith('模型繁忙')
      expect(session.generateTask.running.value).toBe(false)
      // 失败不改试卷与状态，交给用户重试
      expect(session.detail.value?.status).toBe('CREATED')
      expect(session.detail.value?.questions).toHaveLength(2)

      interviewApi.generate.mockRejectedValueOnce(new Error('network reset'))
      await session.onGenerate('itv-1')
      expect(elMessage.error).toHaveBeenCalledWith('出题失败，可以重试（这个接口是幂等的）')
    })

    it('onStart：调用开始接口，回到第一题并清空草稿', async () => {
      const started = makeDetail({ status: 'IN_PROGRESS' })
      interviewApi.start.mockResolvedValueOnce(started)
      const { session } = mountSession()
      session.cursor.value = 1
      session.answerText.value = '草稿'

      await session.onStart('itv-1')

      expect(interviewApi.start).toHaveBeenCalledWith('itv-1')
      expect(session.detail.value).toEqual(started)
      expect(session.cursor.value).toBe(0)
      expect(session.answerText.value).toBe('')
    })

    it('onFinish：登记 interview-finish:<id> 任务，生成后写入报告并把状态置为 FINISHED', async () => {
      let release!: (v: InterviewReportVO) => void
      interviewApi.finish.mockReturnValueOnce(
        new Promise<InterviewReportVO>((resolve) => {
          release = resolve
        }),
      )
      const { session } = mountSession()
      session.detail.value = makeDetail({ status: 'IN_PROGRESS' })

      const pending = session.onFinish('itv-1')
      expect(session.finishTask.running.value).toBe(true)
      expect(aiTaskApi.createTask).toHaveBeenCalledWith(
        expect.objectContaining({
          taskKey: 'interview-finish:itv-1',
          title: '生成面试复盘评估报告（Java 后端一面）',
        }),
      )

      const report = makeReport({ overallScore: 88 })
      release(report)
      await pending

      expect(session.finishTask.running.value).toBe(false)
      expect(session.report.value).toEqual(report)
      expect(session.detail.value?.status).toBe('FINISHED')
      expect(session.stage.value).toBe('report')
      expect(elMessage.success).toHaveBeenCalledWith('报告已生成')
    })
  })

  describe('报告雷达与删除', () => {
    it('radarDims 只包含真实存在的维度；少于 3 个不画雷达图', () => {
      const { session } = mountSession()

      expect(session.radarDims.value).toEqual([])
      expect(session.canRenderRadar.value).toBe(false)

      session.report.value = makeReport({
        technicalScore: 80,
        communicationScore: 70,
        problemSolvingScore: null,
        engineeringScore: null,
        jobFitScore: undefined as unknown as number,
      })
      expect(session.radarDims.value).toEqual([
        { name: '技术深度', value: 80 },
        { name: '沟通表达', value: 70 },
      ])
      expect(session.canRenderRadar.value).toBe(false)

      session.report.value = makeReport()
      expect(session.radarDims.value).toHaveLength(5)
      expect(session.canRenderRadar.value).toBe(true)
    })

    it('onRemove：取消不删；确认后调接口并回调；失败给提示', async () => {
      const onRemoved = vi.fn()
      const { session } = mountSession()

      elMessageBox.confirm.mockRejectedValueOnce(new Error('cancel'))
      await session.onRemove('itv-1', onRemoved)
      expect(interviewApi.remove).not.toHaveBeenCalled()
      expect(onRemoved).not.toHaveBeenCalled()

      elMessageBox.confirm.mockResolvedValueOnce('confirm')
      interviewApi.remove.mockResolvedValueOnce(undefined)
      await session.onRemove('itv-1', onRemoved)
      expect(interviewApi.remove).toHaveBeenCalledWith('itv-1')
      expect(onRemoved).toHaveBeenCalledTimes(1)

      elMessageBox.confirm.mockResolvedValueOnce('confirm')
      interviewApi.remove.mockRejectedValueOnce(new BizError(40401, '面试不存在'))
      await session.onRemove('itv-1', onRemoved)
      expect(elMessage.error).toHaveBeenCalledWith('面试不存在')
    })

    it('reset 清空当前详情、报告与输入', () => {
      const { session } = mountSession()
      session.detail.value = makeDetail()
      session.report.value = makeReport()
      session.cursor.value = 1
      session.answerText.value = 'abc'

      session.reset()

      expect(session.detail.value).toBeNull()
      expect(session.report.value).toBeNull()
      expect(session.cursor.value).toBe(0)
      expect(session.answerText.value).toBe('')
    })
  })

  it('挂载后不会自己发请求（等页面显式调 load）', async () => {
    mountSession()
    await flushPromises()
    expect(interviewApi.detail).not.toHaveBeenCalled()
    expect(interviewApi.generate).not.toHaveBeenCalled()
  })
})
