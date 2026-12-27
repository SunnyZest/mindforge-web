import { defineComponent, h } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  BizError,
  type JobApplicationStage,
  type JobKanbanCardVO,
  type JobKanbanColumnVO,
  type JobKanbanStatsVO,
} from '@mindforge/shared'

import { elMessage } from '@/test/helpers'

const { jobApi } = vi.hoisted(() => ({
  jobApi: { kanban: vi.fn(), kanbanStats: vi.fn(), updateStage: vi.fn() },
}))

vi.mock('@/api/job', () => ({ jobApi }))

import { STAGE_OPTIONS, companyTone, useJobKanban } from './useJobKanban'

function card(overrides: Partial<JobKanbanCardVO> = {}): JobKanbanCardVO {
  return {
    id: 'job-1',
    title: 'Java 后端开发',
    companyName: '字节跳动',
    location: '北京',
    experienceRequired: null,
    educationRequired: null,
    parseStatus: 'SUCCESS',
    applicationStage: 'APPLIED',
    linkedResumeId: null,
    linkedResumeName: null,
    salaryOffer: null,
    nextActionAt: null,
    crmNotes: null,
    matchScore: null,
    interviewCount: 0,
    bestInterviewScore: null,
    createdAt: null,
    updatedAt: null,
    ...overrides,
  }
}

const STATS: JobKanbanStatsVO = {
  totalTracked: 1,
  appliedCount: 1,
  interviewingCount: 0,
  offerCount: 0,
  upcomingScheduleCount: 0,
}

function columnsWith(stage: JobApplicationStage, cards: JobKanbanCardVO[]): JobKanbanColumnVO[] {
  return [{ stage, title: '已投递', count: cards.length, cards }]
}

/** 在真实组件作用域里跑 composable —— onMounted / onScopeDispose 这些钩子需要实例 */
function mountKanban() {
  let kanban!: ReturnType<typeof useJobKanban>
  const wrapper = mount(
    defineComponent({
      setup() {
        kanban = useJobKanban()
        return () => h('div')
      },
    }),
  )
  return { kanban, wrapper }
}

describe('useJobKanban', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    jobApi.kanban.mockResolvedValue(columnsWith('APPLIED', [card()]))
    jobApi.kanbanStats.mockResolvedValue(STATS)
  })

  it('挂载后自动拉取看板与统计', async () => {
    const { kanban } = mountKanban()
    await flushPromises()

    expect(jobApi.kanban).toHaveBeenCalledTimes(1)
    expect(jobApi.kanbanStats).toHaveBeenCalledTimes(1)
    expect(kanban.loading.value).toBe(false)
    expect(kanban.columns.value[0].cards[0].title).toBe('Java 后端开发')
    expect(kanban.stats.value.totalTracked).toBe(1)
  })

  it('加载失败：提示后端消息并结束 loading', async () => {
    jobApi.kanban.mockRejectedValueOnce(new BizError(50001, '看板服务不可用'))
    const { kanban } = mountKanban()
    await flushPromises()

    expect(elMessage.error).toHaveBeenCalledWith('看板服务不可用')
    expect(kanban.loading.value).toBe(false)
  })

  it('快捷改阶段：乐观更新卡片 → 调接口 → 成功后刷新并提示阶段名', async () => {
    jobApi.updateStage.mockResolvedValueOnce(undefined)
    const { kanban } = mountKanban()
    await flushPromises()
    const target = kanban.columns.value[0].cards[0]

    await kanban.onQuickStageChange(target, 'INTERVIEW_1')

    expect(jobApi.updateStage).toHaveBeenCalledWith('job-1', 'INTERVIEW_1')
    expect(target.applicationStage).toBe('INTERVIEW_1')
    expect(elMessage.success).toHaveBeenCalledWith('已移至「技术一面」')
    // 初始 1 次 + 成功后刷新 1 次
    expect(jobApi.kanban).toHaveBeenCalledTimes(2)
  })

  it('快捷改阶段失败：回滚到原阶段并提示', async () => {
    jobApi.updateStage.mockRejectedValueOnce(new BizError(50001, '状态更新失败'))
    const { kanban } = mountKanban()
    await flushPromises()
    const target = kanban.columns.value[0].cards[0]

    await kanban.onQuickStageChange(target, 'OFFER')

    expect(target.applicationStage).toBe('APPLIED')
    expect(elMessage.error).toHaveBeenCalledWith('状态更新失败')
    expect(elMessage.success).not.toHaveBeenCalled()
    // 失败不触发刷新
    expect(jobApi.kanban).toHaveBeenCalledTimes(1)
  })

  it('拖到同一阶段：什么都不做，不打接口', async () => {
    const { kanban } = mountKanban()
    await flushPromises()
    const target = kanban.columns.value[0].cards[0]

    await kanban.onQuickStageChange(target, 'APPLIED')

    expect(jobApi.updateStage).not.toHaveBeenCalled()
  })

  it('updateStage 抛普通异常：回滚并给出通用提示', async () => {
    jobApi.updateStage.mockRejectedValueOnce(new Error('socket hang up'))
    const { kanban } = mountKanban()
    await flushPromises()
    const target = kanban.columns.value[0].cards[0]

    await kanban.onQuickStageChange(target, 'SCREENING')

    expect(target.applicationStage).toBe('APPLIED')
    expect(elMessage.error).toHaveBeenCalledWith('更新状态失败')
  })

  it('openCrmDialog 记录当前卡片并打开弹窗', async () => {
    const { kanban } = mountKanban()
    await flushPromises()
    const target = kanban.columns.value[0].cards[0]

    kanban.openCrmDialog(target)

    expect(kanban.activeCard.value).toBe(target)
    expect(kanban.crmDialogVisible.value).toBe(true)
  })

  it('STAGE_OPTIONS 覆盖后端 8 个阶段', () => {
    expect(STAGE_OPTIONS.map((s) => s.value)).toEqual([
      'WISHLIST',
      'APPLIED',
      'SCREENING',
      'INTERVIEW_1',
      'INTERVIEW_2',
      'HR',
      'OFFER',
      'REJECTED',
    ])
  })

  it('companyTone：同名公司颜色稳定，且落在色板内', () => {
    const first = companyTone('字节跳动')
    expect(companyTone('字节跳动')).toEqual(first)
    expect(first.bg).toContain('--mf-')
    // 空串（公司名缺失）也不能抛错
    expect(companyTone('')).toBeTruthy()
  })
})
