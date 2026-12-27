import { defineComponent, h } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { BizError, type JobDetailVO } from '@mindforge/shared'

import { elMessage } from '@/test/helpers'

const { pushMock, routeState, jobApi } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  routeState: { params: { id: 'j-1' } },
  jobApi: { detail: vi.fn(), parse: vi.fn() },
}))

vi.mock('vue-router', () => ({
  useRoute: () => routeState,
  useRouter: () => ({ push: pushMock }),
}))
vi.mock('@/api/job', () => ({ jobApi }))

import { useJobDetail } from './useJobDetail'

function makeDetail(overrides: Partial<JobDetailVO> = {}): JobDetailVO {
  return {
    id: 'j-1',
    title: 'Java 后端开发',
    companyName: '字节跳动',
    location: '北京',
    sourceUrl: 'https://jobs.example.com/1',
    experienceRequired: '3-5 年',
    educationRequired: '本科',
    rawContent: '岗位要求：熟悉 Redis 与 MySQL，了解消息队列。',
    structuredJson: {
      title: 'Java 后端开发',
      companyName: '字节跳动',
      location: '北京',
      experienceRequired: '3-5 年',
      educationRequired: '本科',
      summary: '负责交易链路后端',
      responsibilities: ['负责订单系统开发', '参与架构升级'],
      skills: [
        { name: 'Java', type: 'LANGUAGE', required: true, requiredLevel: '精通' },
        { name: 'Redis', type: 'TOOL', required: true, requiredLevel: null },
        { name: 'Kafka', type: 'FRAMEWORK', required: false, requiredLevel: null },
      ],
      benefits: ['五险一金', '免费三餐'],
    },
    parseStatus: 'SUCCESS',
    applicationStage: 'APPLIED',
    errorMessage: null,
    status: 1,
    createdAt: '2026-12-01T10:00:00',
    updatedAt: '2026-12-02T10:00:00',
    ...overrides,
  }
}

function mountDetail() {
  let api!: ReturnType<typeof useJobDetail>
  const wrapper = mount(
    defineComponent({
      setup() {
        api = useJobDetail()
        return () => h('div')
      },
    }),
  )
  return { api, wrapper }
}

describe('useJobDetail（职位详情页状态）', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    routeState.params.id = 'j-1'
    jobApi.detail.mockResolvedValue(makeDetail())
    jobApi.parse.mockResolvedValue(makeDetail({ parseStatus: 'SUCCESS' }))
    document.body.innerHTML = ''
  })

  it('挂载加载详情并写入状态；阶段标签覆盖全部枚举', async () => {
    const { api } = mountDetail()
    await flushPromises()

    expect(jobApi.detail).toHaveBeenCalledWith('j-1')
    expect(api.detail.value?.title).toBe('Java 后端开发')
    expect(api.loading.value).toBe(false)
    expect(api.STAGE_LABELS.APPLIED).toBe('已投递')
    expect(api.STAGE_LABELS.REJECTED).toBe('未通过 / 已归档')
  })

  it('加载失败：显示后端文案并复位 loading', async () => {
    jobApi.detail.mockRejectedValueOnce(new BizError(40400, '职位不存在'))
    const { api } = mountDetail()
    await flushPromises()

    expect(elMessage.error).toHaveBeenCalledWith('职位不存在')
    expect(api.loading.value).toBe(false)
  })

  it('解析：成功直接替换详情；失败提示错误并重新拉详情拿失败原因', async () => {
    const { api } = mountDetail()
    await flushPromises()

    await api.onParse()
    expect(jobApi.parse).toHaveBeenCalledWith('j-1')
    expect(elMessage.success).toHaveBeenCalledWith('解析完成')
    expect(api.parsing.value).toBe(false)

    vi.clearAllMocks()
    jobApi.parse.mockRejectedValueOnce(new BizError(50001, '模型超时'))
    await api.onParse()
    expect(elMessage.error).toHaveBeenCalledWith('模型超时')
    expect(jobApi.detail).toHaveBeenCalledWith('j-1')
    expect(api.parsing.value).toBe(false)
  })

  it('原文高亮：不区分大小写切片；找不到时给说明；空值忽略', async () => {
    const { api } = mountDetail()
    await flushPromises()

    await api.locate('')
    expect(api.rawParts.value).toEqual({
      before: '岗位要求：熟悉 Redis 与 MySQL，了解消息队列。',
      hit: '',
      after: '',
    })

    const scrollIntoView = vi.fn()
    api.rawRef.value = {
      querySelector: vi.fn(() => ({ scrollIntoView })),
    } as unknown as HTMLElement

    await api.locate('redis')
    expect(api.rawParts.value.hit).toBe('Redis')
    expect(api.rawParts.value.before).toBe('岗位要求：熟悉 ')
    expect(api.rawParts.value.after).toBe(' 与 MySQL，了解消息队列。')
    expect(api.missNote.value).toBe('')
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'center', behavior: 'smooth' })

    await api.locate('Kubernetes')
    expect(api.rawParts.value.hit).toBe('')
    expect(api.missNote.value).toContain('「Kubernetes」在原文里没找到')

    // 再点一个能命中的：提示清空
    await api.locate('MySQL')
    expect(api.missNote.value).toBe('')
  })

  it('rawParts 在无原文或无高亮词时原样返回', async () => {
    jobApi.detail.mockResolvedValueOnce(makeDetail({ rawContent: null }))
    const { api } = mountDetail()
    await flushPromises()

    expect(api.rawParts.value).toEqual({ before: '', hit: '', after: '' })
    await api.locate('Java')
    expect(api.rawParts.value.hit).toBe('')
  })

  it('safeSourceUrl 只放行 http / https，其它协议（含 javascript:）一律 null', async () => {
    jobApi.detail.mockResolvedValueOnce(makeDetail({ sourceUrl: '  https://jobs.example.com/1  ' }))
    const first = mountDetail()
    await flushPromises()
    expect(first.api.safeSourceUrl.value).toBe('https://jobs.example.com/1')
    first.wrapper.unmount()

    jobApi.detail.mockResolvedValueOnce(makeDetail({ sourceUrl: 'javascript:alert(1)' }))
    const second = mountDetail()
    await flushPromises()
    expect(second.api.safeSourceUrl.value).toBeNull()
    second.wrapper.unmount()

    jobApi.detail.mockResolvedValueOnce(makeDetail({ sourceUrl: null }))
    const third = mountDetail()
    await flushPromises()
    expect(third.api.safeSourceUrl.value).toBeNull()
  })

  it('scrollToMatch：锚点存在时滚动过去，不存在时静默忽略', async () => {
    const { api } = mountDetail()
    await flushPromises()

    api.scrollToMatch()

    const target = document.createElement('div')
    target.id = 'job-match-section'
    target.scrollIntoView = vi.fn()
    document.body.appendChild(target)

    api.scrollToMatch()
    expect(target.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' })
  })

  it('返回列表跳回 jobs 路由', async () => {
    const { api } = mountDetail()
    await flushPromises()

    api.goBack()
    expect(pushMock).toHaveBeenCalledWith({ name: 'jobs' })
  })
})
