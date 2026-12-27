import { defineComponent, h } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  BizError,
  type InterviewMistakeStatsVO,
  type InterviewMistakeVO,
} from '@mindforge/shared'

import { elMessage } from '@/test/helpers'

const { interviewApi } = vi.hoisted(() => ({
  interviewApi: {
    mistakeStats: vi.fn(),
    pageMistakes: vi.fn(),
    practiceQuestion: vi.fn(),
  },
}))

vi.mock('@/api/interview', () => ({ interviewApi }))

import { useMistakePractice } from './useMistakePractice'

function makeMistake(overrides: Partial<InterviewMistakeVO> = {}): InterviewMistakeVO {
  return {
    questionId: 'q1',
    interviewId: 'itv-1',
    interviewTitle: 'Java 后端一面',
    interviewType: 'TECHNICAL',
    questionNo: 1,
    questionType: 'TECHNICAL',
    difficulty: 'MEDIUM',
    question: 'Redis 为什么快？',
    userAnswer: '纯内存',
    score: 40,
    mastered: false,
    aiAnalysis: null,
    expectedPoints: ['单线程模型', 'IO 多路复用'],
    answeredAt: '2026-12-01T10:00:00',
    ...overrides,
  }
}

const STATS: InterviewMistakeStatsVO = {
  totalAnswered: 3,
  weakCount: 1,
  masteredCount: 2,
  averageScore: 70,
}

function mountPractice(emit?: (event: 'statsLoaded', stats: InterviewMistakeStatsVO) => void) {
  let api!: ReturnType<typeof useMistakePractice>
  const wrapper = mount(
    defineComponent({
      setup() {
        api = useMistakePractice(emit)
        return () => h('div')
      },
    }),
  )
  return { api, wrapper }
}

describe('useMistakePractice（错题本）', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    interviewApi.mistakeStats.mockResolvedValue(STATS)
    interviewApi.pageMistakes.mockResolvedValue({
      page: 1,
      pageSize: 10,
      total: 1,
      records: [makeMistake()],
    })
  })

  it('挂载即刷新：统计与列表并发加载，统计回调给父组件', async () => {
    const onStats = vi.fn()
    const { api } = mountPractice(onStats)
    await flushPromises()

    expect(interviewApi.mistakeStats).toHaveBeenCalledTimes(1)
    expect(interviewApi.pageMistakes).toHaveBeenCalledWith({
      page: 1,
      pageSize: 10,
      masteryStatus: 'WEAK',
      questionType: undefined,
      difficulty: undefined,
      keyword: undefined,
    })
    expect(api.stats.value).toEqual(STATS)
    expect(api.rows.value).toHaveLength(1)
    expect(api.total.value).toBe(1)
    expect(api.loading.value).toBe(false)
    expect(onStats).toHaveBeenCalledTimes(1)
    expect(onStats.mock.calls[0][0]).toBe('statsLoaded')
    expect(onStats.mock.calls[0][1]).toMatchObject(STATS)
  })

  it('统计失败静默；列表失败提示后端消息并结束 loading', async () => {
    interviewApi.mistakeStats.mockRejectedValueOnce(new Error('boom'))
    interviewApi.pageMistakes.mockRejectedValueOnce(new BizError(50001, '错题服务不可用'))
    const { api } = mountPractice()
    await flushPromises()

    expect(api.loading.value).toBe(false)
    expect(elMessage.error).toHaveBeenCalledTimes(1)
    expect(elMessage.error).toHaveBeenCalledWith('错题服务不可用')

    interviewApi.pageMistakes.mockRejectedValueOnce(new Error('network'))
    await api.loadList()
    expect(elMessage.error).toHaveBeenLastCalledWith('加载错题本失败')
  })

  it('切换掌握状态 / 搜索：回第一页并带过滤条件重新查询', async () => {
    const { api } = mountPractice()
    await flushPromises()
    api.query.page = 3

    api.onSwitchMastery('MASTERED')
    await flushPromises()
    expect(api.query.masteryStatus).toBe('MASTERED')
    expect(api.query.page).toBe(1)
    expect(interviewApi.pageMistakes).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, masteryStatus: 'MASTERED' }),
    )

    api.query.page = 2
    api.query.keyword = '  redis  '
    api.onSearch()
    await flushPromises()
    expect(api.query.page).toBe(1)
    expect(interviewApi.pageMistakes).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, keyword: 'redis' }),
    )
  })

  it('toggleReveal 切换展开状态（替换 Set 以触发响应式）', () => {
    const { api } = mountPractice()

    api.toggleReveal('q1')
    expect(api.revealedIds.value.has('q1')).toBe(true)

    const firstSet = api.revealedIds.value
    api.toggleReveal('q2')
    expect(api.revealedIds.value).not.toBe(firstSet)
    expect([...api.revealedIds.value]).toEqual(['q1', 'q2'])

    api.toggleReveal('q1')
    expect(api.revealedIds.value.has('q1')).toBe(false)
  })

  it('openPractice 预填上一次作答（null 兜底空串）并打开弹窗', () => {
    const { api } = mountPractice()

    api.openPractice(makeMistake({ questionId: 'q1', userAnswer: '上次的回答' }))
    expect(api.practicingItem.value?.questionId).toBe('q1')
    expect(api.practiceAnswer.value).toBe('上次的回答')
    expect(api.practiceVisible.value).toBe(true)

    api.openPractice(makeMistake({ questionId: 'q2', userAnswer: null }))
    expect(api.practiceAnswer.value).toBe('')
  })

  it('submitPractice：无题目直接返回；空答案本地拦截；未掌握时提示最新得分', async () => {
    const { api } = mountPractice()
    await flushPromises()

    await api.submitPractice()
    expect(interviewApi.practiceQuestion).not.toHaveBeenCalled()

    api.practicingItem.value = makeMistake()
    api.practiceAnswer.value = '   '
    await api.submitPractice()
    expect(elMessage.warning).toHaveBeenCalledWith('请先填写重练回答内容')
    expect(interviewApi.practiceQuestion).not.toHaveBeenCalled()

    interviewApi.practiceQuestion.mockResolvedValueOnce(
      makeMistake({ score: 85, mastered: false }),
    )
    api.practiceAnswer.value = ' 增加了单线程与 IO 多路复用  '
    await api.submitPractice()

    expect(interviewApi.practiceQuestion).toHaveBeenCalledWith('q1', {
      answer: '增加了单线程与 IO 多路复用',
    })
    expect(elMessage.success).toHaveBeenCalledWith('重练评分完成：最新得分 85 分')
    expect(api.practiceVisible.value).toBe(false)
    expect(api.revealedIds.value.has('q1')).toBe(true)
    expect(api.practiceSubmitting.value).toBe(false)
    // 重练后刷新统计与列表
    expect(interviewApi.mistakeStats).toHaveBeenCalledTimes(2)
    expect(interviewApi.pageMistakes).toHaveBeenCalledTimes(2)
  })

  it('submitPractice：本次攻克薄弱题时提示分数提升', async () => {
    const { api } = mountPractice()
    await flushPromises()

    api.practicingItem.value = makeMistake({ score: 40, mastered: false })
    api.practiceAnswer.value = '完整回答'
    interviewApi.practiceQuestion.mockResolvedValueOnce(
      makeMistake({ score: 80, mastered: true }),
    )

    await api.submitPractice()

    expect(elMessage.success).toHaveBeenCalledWith('恭喜攻克该题！得分从 40 分提升至 80 分')
  })

  it('submitPractice 失败：提示错误、保留弹窗与输入，复位提交中', async () => {
    const { api } = mountPractice()
    await flushPromises()
    api.openPractice(makeMistake())
    api.practiceAnswer.value = '回答'

    interviewApi.practiceQuestion.mockRejectedValueOnce(new BizError(50001, '评分服务不可用'))
    await api.submitPractice()
    expect(elMessage.error).toHaveBeenCalledWith('评分服务不可用')
    expect(api.practiceVisible.value).toBe(true)
    expect(api.practiceSubmitting.value).toBe(false)

    interviewApi.practiceQuestion.mockRejectedValueOnce(new Error('network'))
    await api.submitPractice()
    expect(elMessage.error).toHaveBeenLastCalledWith('重练评分失败，请稍后重试')
    expect(api.practiceSubmitting.value).toBe(false)
  })

  it('emptyText 按掌握状态与是否有历史作答区分文案', async () => {
    interviewApi.mistakeStats.mockResolvedValueOnce({
      totalAnswered: 0,
      weakCount: 0,
      masteredCount: 0,
      averageScore: null,
    })
    const { api } = mountPractice()
    await flushPromises()
    expect(api.emptyText.value).toBe(
      '暂无错题记录（完成并结束模拟面试后，低分与漏答题目会自动归集到这里）',
    )

    api.stats.value = STATS
    expect(api.emptyText.value).toBe('太棒了！当前筛选条件下没有低于 75 分的薄弱题目')

    api.query.masteryStatus = 'MASTERED'
    expect(api.emptyText.value).toBe('暂无已掌握（≥75分）的题目，快去重练攻克薄弱项吧')

    api.query.masteryStatus = 'ALL'
    expect(api.emptyText.value).toBe('暂无已作答的面试题目')
  })
})
