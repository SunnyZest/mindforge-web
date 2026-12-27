import { defineComponent, h } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { BizError, type SalaryEstimateVO } from '@mindforge/shared'

import { elMessage } from '@/test/helpers'

const { salaryApi } = vi.hoisted(() => ({
  salaryApi: {
    estimate: vi.fn(),
    history: vi.fn(),
  },
}))

vi.mock('@/api/salary', () => ({ salaryApi }))

import { useSalaryEstimate } from './useSalaryEstimate'

function makeEstimate(overrides: Partial<SalaryEstimateVO> = {}): SalaryEstimateVO {
  return {
    id: 's1',
    city: '杭州',
    position: 'Java 后端开发',
    yearsOfExperience: 3,
    education: '本科',
    companyType: '大厂',
    skills: ['Java'],
    currentAnnualSalary: 300000,
    monthlyP50: 25000,
    monthlyP75: 30000,
    monthlyP90: 35000,
    annualP50: 300000,
    annualP75: 360000,
    annualP90: 420000,
    monthsPerYear: 15,
    confidence: 'HIGH',
    basis: ['同城同岗位样本'],
    factors: ['大厂溢价'],
    caveat: 'AI 估算，仅供参考',
    cached: false,
    createdAt: '2026-12-27T10:00:00',
    ...overrides,
  }
}

function mountComposable() {
  let api!: ReturnType<typeof useSalaryEstimate>
  const wrapper = mount(
    defineComponent({
      setup() {
        api = useSalaryEstimate()
        return () => h('div')
      },
    }),
  )
  return { api, wrapper }
}

describe('useSalaryEstimate（薪酬测算页状态）', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    salaryApi.estimate.mockResolvedValue(makeEstimate())
    salaryApi.history.mockResolvedValue({
      page: 1,
      pageSize: 10,
      total: 1,
      records: [makeEstimate()],
    })
  })

  it('初始表单默认年限 3、选项为空；挂载后加载第一页历史', async () => {
    const { api } = mountComposable()
    await flushPromises()

    expect(api.form.city).toBe('')
    expect(api.form.position).toBe('')
    expect(api.form.yearsOfExperience).toBe(3)
    expect(api.form.education).toBe('')
    expect(api.form.companyType).toBe('')
    expect(api.form.skills).toEqual([])
    expect(api.currentSalaryWan.value).toBeNull()
    expect(api.result.value).toBeNull()

    expect(salaryApi.history).toHaveBeenCalledWith({ page: 1, pageSize: 10 })
    expect(api.history.value).toHaveLength(1)
    expect(api.historyTotal.value).toBe(1)
    expect(api.historyPage.value).toBe(1)
    expect(api.historyLoading.value).toBe(false)
  })

  it('历史加载失败：BizError 显示后端文案，普通错误用默认提示，loading 复位', async () => {
    salaryApi.history.mockRejectedValueOnce(new BizError(50001, '历史服务异常'))
    const first = mountComposable()
    await flushPromises()
    expect(elMessage.error).toHaveBeenCalledWith('历史服务异常')
    expect(first.api.historyLoading.value).toBe(false)
    first.wrapper.unmount()

    salaryApi.history.mockRejectedValueOnce(new Error('network'))
    mountComposable()
    await flushPromises()
    expect(elMessage.error).toHaveBeenLastCalledWith('加载历史失败')
  })

  it('估算校验：城市 / 岗位为空或只有空白时提示，不发请求', async () => {
    const { api } = mountComposable()
    await flushPromises()
    vi.clearAllMocks()

    await api.estimate()
    expect(elMessage.warning).toHaveBeenCalledWith('城市和岗位是必填的')

    api.form.city = '杭州'
    api.form.position = '   '
    await api.estimate()
    expect(salaryApi.estimate).not.toHaveBeenCalled()

    api.form.city = '  '
    api.form.position = 'Java 后端'
    await api.estimate()
    expect(salaryApi.estimate).not.toHaveBeenCalled()
    expect(elMessage.warning).toHaveBeenCalledTimes(3)
  })

  it('估算成功：裁剪首尾空格、可选字段为空不传、年包按万换算成元，写入结果并重载历史', async () => {
    const { api } = mountComposable()
    await flushPromises()
    vi.clearAllMocks()
    salaryApi.history.mockResolvedValue({
      page: 1,
      pageSize: 10,
      total: 2,
      records: [makeEstimate(), makeEstimate({ id: 's2' })],
    })

    api.form.city = ' 杭州 '
    api.form.position = ' Java 后端开发 '
    api.form.yearsOfExperience = 5
    api.currentSalaryWan.value = 25.5

    await api.estimate()

    expect(salaryApi.estimate).toHaveBeenCalledWith({
      city: '杭州',
      position: 'Java 后端开发',
      yearsOfExperience: 5,
      education: undefined,
      companyType: undefined,
      skills: undefined,
      currentAnnualSalary: 255000,
    })
    expect(api.result.value?.id).toBe('s1')
    expect(api.loading.value).toBe(false)
    expect(salaryApi.history).toHaveBeenCalledWith({ page: 1, pageSize: 10 })
    expect(api.history.value).toHaveLength(2)
    expect(elMessage.info).not.toHaveBeenCalled()
  })

  it('估算成功：填了学历 / 公司类型 / 技术栈时原样带上', async () => {
    const { api } = mountComposable()
    await flushPromises()
    vi.clearAllMocks()
    api.form.city = '北京'
    api.form.position = '后端'
    api.form.education = '硕士'
    api.form.companyType = '外企'
    api.form.skills = ['Java', 'Kafka']

    await api.estimate()

    expect(salaryApi.estimate).toHaveBeenCalledWith({
      city: '北京',
      position: '后端',
      yearsOfExperience: 3,
      education: '硕士',
      companyType: '外企',
      skills: ['Java', 'Kafka'],
      currentAnnualSalary: undefined,
    })
  })

  it('命中 7 天缓存：仍展示结果，并提示同参数复用上次结果', async () => {
    salaryApi.estimate.mockResolvedValueOnce(makeEstimate({ cached: true }))
    const { api } = mountComposable()
    await flushPromises()

    api.form.city = '杭州'
    api.form.position = 'Java 后端'
    await api.estimate()

    expect(elMessage.info).toHaveBeenCalledWith('参数没变，直接给你上次的结果（7 天内同参数不重复估算）')
    expect(api.result.value?.cached).toBe(true)
  })

  it('估算失败：提示错误、不覆盖已有结果、不刷新历史，loading 复位', async () => {
    const { api } = mountComposable()
    await flushPromises()
    const previous = makeEstimate({ id: 'old' })
    api.result.value = previous
    vi.clearAllMocks()

    salaryApi.estimate.mockRejectedValueOnce(new BizError(50002, '模型繁忙'))
    api.form.city = '杭州'
    api.form.position = 'Java 后端'
    await api.estimate()

    expect(elMessage.error).toHaveBeenCalledWith('模型繁忙')
    expect(api.result.value).toEqual(previous)
    expect(salaryApi.history).not.toHaveBeenCalled()
    expect(api.loading.value).toBe(false)

    salaryApi.estimate.mockRejectedValueOnce(new Error('timeout'))
    await api.estimate()
    expect(elMessage.error).toHaveBeenLastCalledWith('估算失败，请稍后重试')
  })

  it('loadHistory 指定页码：写入列表与当前页；默认沿用当前页', async () => {
    const { api } = mountComposable()
    await flushPromises()
    vi.clearAllMocks()

    await api.loadHistory(3)
    expect(salaryApi.history).toHaveBeenLastCalledWith({ page: 3, pageSize: 10 })
    expect(api.historyPage.value).toBe(3)

    await api.loadHistory()
    expect(salaryApi.history).toHaveBeenLastCalledWith({ page: 3, pageSize: 10 })
    expect(api.historyLoading.value).toBe(false)
  })

  it('showHistory 回看：只切换结果，不重新估算也不刷新历史', async () => {
    const { api } = mountComposable()
    await flushPromises()
    vi.clearAllMocks()
    const item = makeEstimate({ id: 'history-1', cached: true })

    api.showHistory(item)

    expect(api.result.value).toEqual(item)
    expect(salaryApi.estimate).not.toHaveBeenCalled()
    expect(salaryApi.history).not.toHaveBeenCalled()
    expect(elMessage.info).not.toHaveBeenCalled()
  })
})
