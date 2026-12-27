import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  BizError,
  type ExtractedJobEventVO,
  type InvitationExtractVO,
  type JobEventVO,
} from '@mindforge/shared'

import { elMessage } from '@/test/helpers'

const { calendarApi } = vi.hoisted(() => ({
  calendarApi: {
    list: vi.fn(),
    create: vi.fn(),
    extractInvitation: vi.fn(),
  },
}))

vi.mock('@/api/calendar', () => ({ calendarApi }))

import { useInvitationExtract } from './useInvitationExtract'

function makeExtracted(overrides: Partial<ExtractedJobEventVO> = {}): ExtractedJobEventVO {
  return {
    title: '字节跳动一面',
    companyName: '字节跳动',
    positionName: 'Java 后端',
    eventType: 'INTERVIEW_1',
    eventAt: '2027-01-05T14:00',
    eventAtDerived: false,
    durationMinutes: 60,
    eventMode: 'ONLINE',
    location: '北京海淀',
    meetingUrl: 'https://meet.example.com/abc',
    interviewer: '王工',
    note: '带电脑',
    evidence: {},
    matchedJobId: 'job-1',
    matchedJobTitle: 'Java 后端开发',
    ...overrides,
  }
}

function mountExtract(options: Parameters<typeof useInvitationExtract>[0]) {
  let api!: ReturnType<typeof useInvitationExtract>
  const wrapper = mount(
    defineComponent({
      setup() {
        api = useInvitationExtract(options)
        return () => h('div')
      },
    }),
  )
  return { api, wrapper }
}

describe('useInvitationExtract（面试邀约 → 日历候选）', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    calendarApi.extractInvitation.mockResolvedValue({
      events: [],
      sourceLength: 0,
      warning: null,
    } satisfies InvitationExtractVO)
    calendarApi.list.mockResolvedValue([])
    calendarApi.create.mockResolvedValue(undefined)
  })

  it('文本为空时直接提示，不打接口', async () => {
    const { api } = mountExtract({ jobs: { value: [] } as never })

    await api.onExtract()

    expect(elMessage.warning).toHaveBeenCalledWith('请先粘贴邀约内容')
    expect(calendarApi.extractInvitation).not.toHaveBeenCalled()
    expect(api.step.value).toBe('input')
  })

  it('文件模式未选文件时提示；没有识别出日程时带 warning 退回输入步', async () => {
    const { api } = mountExtract({ jobs: { value: [] } as never })
    api.sourceTab.value = 'file'

    await api.onExtract()
    expect(elMessage.warning).toHaveBeenCalledWith('请先选择文件')

    api.text.value = '忽略'
    api.sourceTab.value = 'text'
    api.text.value = '下周三下午两点面试'
    calendarApi.extractInvitation.mockResolvedValueOnce({
      events: [],
      sourceLength: 9,
      warning: '图片比较模糊，时间没识别出来',
    })
    await api.onExtract()

    expect(elMessage.warning).toHaveBeenCalledWith({
      message: '图片比较模糊，时间没识别出来',
      duration: 6000,
    })
    expect(api.step.value).toBe('input')
    expect(api.rows.value).toEqual([])
  })

  it('文本抽取成功：请求体去空白、行字段兜底、判重命中，并进入预览步', async () => {
    const events = [
      makeExtracted(),
      makeExtracted({
        title: null,
        companyName: '腾讯',
        positionName: '后端开发',
        eventType: null,
        eventAt: null,
        eventAtDerived: true,
        location: null,
        meetingUrl: null,
        interviewer: null,
        note: null,
        matchedJobId: null,
        matchedJobTitle: null,
      }),
    ]
    calendarApi.extractInvitation.mockResolvedValueOnce({
      events,
      sourceLength: 120,
      warning: '时间由「下周三」换算，请核对',
    })
    calendarApi.list.mockResolvedValueOnce([
      {
        jobId: 'job-1',
        eventAt: '2027-01-05T14:00:00',
        title: '字节跳动一面',
      },
    ] as unknown as JobEventVO[])
    const { api } = mountExtract({ jobs: { value: [] } as never })
    api.text.value = '  字节下周一下午 2 点一面，腾讯待定  '

    await expect(api.onExtract()).resolves.toBeUndefined()

    expect(calendarApi.extractInvitation).toHaveBeenCalledWith({
      source: 'TEXT',
      text: '字节下周一下午 2 点一面，腾讯待定',
    })
    expect(api.step.value).toBe('preview')
    expect(api.warning.value).toBe('时间由「下周三」换算，请核对')
    expect(api.elapsed.value).toBe(0)

    const [row1, row2] = api.rows.value
    expect(row1).toMatchObject({
      checked: true,
      title: '字节跳动一面',
      eventType: 'INTERVIEW_1',
      eventAt: '2027-01-05T14:00:00',
      eventMode: 'ONLINE',
      jobId: 'job-1',
      eventAtDerived: false,
      eventTypeMissing: false,
      eventAtMissing: false,
      duplicated: true,
      note: '面试官：王工；会议链接：https://meet.example.com/abc；地点：北京海淀；带电脑',
    })
    // 原文没给时间、没匹配到职位：默认不勾选，标题用「公司 + 岗位」兜底
    expect(row2).toMatchObject({
      checked: false,
      title: '腾讯 后端开发',
      eventType: null,
      eventAt: '',
      jobId: '',
      eventAtDerived: true,
      eventTypeMissing: true,
      eventAtMissing: true,
      duplicated: false,
      note: '',
    })
    // 判重用首尾日期范围查询：早的 01-05 到 01-05
    expect(calendarApi.list).toHaveBeenCalledWith({ from: '2027-01-05', to: '2027-01-05' })
  })

  it('判重接口失败不阻断：仍进入预览，只是不标记重复', async () => {
    calendarApi.extractInvitation.mockResolvedValueOnce({
      events: [makeExtracted()],
      sourceLength: 20,
      warning: null,
    })
    calendarApi.list.mockRejectedValueOnce(new Error('network'))
    const { api } = mountExtract({ jobs: { value: [] } as never })
    api.text.value = '预约面试'

    await api.onExtract()

    expect(api.step.value).toBe('preview')
    expect(api.rows.value[0].duplicated).toBe(false)
    expect(elMessage.error).not.toHaveBeenCalled()
  })

  it('抽取接口报错：提示错误并退回输入步，内容保留', async () => {
    calendarApi.extractInvitation.mockRejectedValueOnce(new BizError(50001, '识别服务异常'))
    const { api } = mountExtract({ jobs: { value: [] } as never })
    api.text.value = '面试邀约原文'

    await api.onExtract()

    expect(elMessage.error).toHaveBeenCalledWith('识别服务异常')
    expect(api.step.value).toBe('input')
    expect(api.text.value).toBe('面试邀约原文')

    calendarApi.extractInvitation.mockRejectedValueOnce(new Error('timeout'))
    await api.onExtract()
    expect(elMessage.error).toHaveBeenCalledWith('识别失败，请重试')
  })

  it('文件选择：校验类型 / 空文件 / 体积上限，合法文件读成纯 base64', async () => {
    const { api } = mountExtract({ jobs: { value: [] } as never })

    await api.handleFileSelect(new File(['x'], 'resume.exe'))
    expect(elMessage.error).toHaveBeenCalledWith('只支持 PDF / DOCX / TXT / MD / PNG / JPG / JPEG')

    await api.handleFileSelect(new File([], 'empty.pdf'))
    expect(elMessage.warning).toHaveBeenCalledWith('不能上传空文件（0 字节）')

    const big = new File(['x'], 'big.pdf')
    Object.defineProperty(big, 'size', { value: 10 * 1024 * 1024 + 1 })
    await api.handleFileSelect(big)
    expect(elMessage.error).toHaveBeenCalledWith('文件不能超过 10MB')
    expect(api.picked.value).toBeNull()

    await api.handleFileSelect(new File(['hello'], 'invite.png'))
    expect(api.picked.value).toEqual({
      name: 'invite.png',
      fileType: 'PNG',
      base64: 'aGVsbG8=',
    })
    expect(api.pickingFile.value).toBe(false)

    await api.handleFileSelect(new File(['img'], 'photo.jpeg'))
    expect(api.picked.value?.fileType).toBe('JPG')
  })

  it('文件模式抽取：请求体带 fileType 与 contentBase64', async () => {
    calendarApi.extractInvitation.mockResolvedValueOnce({
      events: [makeExtracted()],
      sourceLength: 20,
      warning: null,
    })
    const { api } = mountExtract({ jobs: { value: [] } as never })
    api.sourceTab.value = 'file'
    await api.handleFileSelect(new File(['hello'], 'invite.pdf'))

    await api.onExtract()

    expect(calendarApi.extractInvitation).toHaveBeenCalledWith({
      source: 'FILE',
      fileType: 'PDF',
      contentBase64: 'aGVsbG8=',
    })
    expect(api.step.value).toBe('preview')
  })

  it('blocking / canSubmit / footText 随勾选行的完整度变化', async () => {
    calendarApi.extractInvitation.mockResolvedValueOnce({
      events: [makeExtracted(), makeExtracted({ eventAt: null, matchedJobId: null })],
      sourceLength: 20,
      warning: null,
    })
    const { api } = mountExtract({ jobs: { value: [] } as never })
    api.text.value = '预约面试'
    await api.onExtract()

    expect(api.checkedCount.value).toBe(1)
    expect(api.blocking.value).toBe(0)
    expect(api.canSubmit.value).toBe(true)
    expect(api.footText.value).toBe('勾选 1 条。导入前请核对时间 —— 提醒会在日程开始前 24 小时内发出。')

    // 用户勾选了一条缺时间的行：需要先补全才能提交
    api.rows.value[1].checked = true
    expect(api.checkedCount.value).toBe(2)
    expect(api.blocking.value).toBe(1)
    expect(api.canSubmit.value).toBe(false)
    expect(api.footText.value).toBe(
      '勾选 2 条，其中 1 条还缺职位或时间。导入前请核对时间 —— 提醒会在日程开始前 24 小时内发出。',
    )

    // 什么也不勾
    api.rows.value.forEach((r) => (r.checked = false))
    expect(api.checkedCount.value).toBe(0)
    expect(api.canSubmit.value).toBe(false)
  })

  it('onImport：逐条创建日程（空类型/形式/标题兜底）；没有勾选直接返回', async () => {
    const onImportSuccess = vi.fn()
    const closeDialog = vi.fn()
    const { api } = mountExtract({ jobs: { value: [] } as never, onImportSuccess, closeDialog })

    await api.onImport()
    expect(calendarApi.create).not.toHaveBeenCalled()

    api.rows.value = [
      {
        checked: true,
        title: '字节跳动一面',
        eventType: 'INTERVIEW_1',
        eventAt: '2027-01-05T14:00:00',
        eventMode: 'ONLINE',
        jobId: 'job-1',
        eventAtDerived: false,
        eventTypeMissing: false,
        eventAtMissing: false,
        duplicated: false,
        note: '带电脑',
      },
      {
        checked: true,
        title: '   ',
        eventType: null,
        eventAt: '2027-01-06T10:00:00',
        eventMode: '',
        jobId: 'job-2',
        eventAtDerived: false,
        eventTypeMissing: true,
        eventAtMissing: false,
        duplicated: false,
        note: '',
      },
      {
        checked: false,
        title: '不导入',
        eventType: 'OTHER',
        eventAt: '2027-01-07T10:00:00',
        eventMode: 'PHONE',
        jobId: 'job-3',
        eventAtDerived: false,
        eventTypeMissing: false,
        eventAtMissing: false,
        duplicated: false,
        note: '',
      },
    ]

    await api.onImport()

    expect(calendarApi.create).toHaveBeenCalledTimes(2)
    expect(calendarApi.create).toHaveBeenNthCalledWith(1, {
      jobId: 'job-1',
      eventType: 'INTERVIEW_1',
      title: '字节跳动一面',
      eventAt: '2027-01-05T14:00:00',
      durationMinutes: 60,
      eventMode: 'ONLINE',
      location: undefined,
      note: '带电脑',
    })
    expect(calendarApi.create).toHaveBeenNthCalledWith(2, {
      jobId: 'job-2',
      eventType: 'OTHER',
      title: '面试日程',
      eventAt: '2027-01-06T10:00:00',
      durationMinutes: 60,
      eventMode: 'ONLINE',
      location: undefined,
      note: undefined,
    })
    expect(elMessage.success).toHaveBeenCalledWith('成功导入 2 场日程')
    expect(onImportSuccess).toHaveBeenCalledWith(2)
    expect(closeDialog).toHaveBeenCalledTimes(1)
    expect(api.importing.value).toBe(false)
  })

  it('onImport 中途失败：提示已成功多少场，不回调成功、不关弹窗', async () => {
    const onImportSuccess = vi.fn()
    const closeDialog = vi.fn()
    const { api } = mountExtract({ jobs: { value: [] } as never, onImportSuccess, closeDialog })
    calendarApi.create
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new BizError(40001, '事件时间不能早于今天'))

    const baseRow = {
      checked: true,
      title: '一面',
      eventType: 'INTERVIEW_1' as const,
      eventAt: '2027-01-05T14:00:00',
      eventMode: 'ONLINE' as const,
      jobId: 'job-1',
      eventAtDerived: false,
      eventTypeMissing: false,
      eventAtMissing: false,
      duplicated: false,
      note: '',
    }
    api.rows.value = [baseRow, { ...baseRow, title: '二面' }]

    await api.onImport()

    expect(elMessage.error).toHaveBeenCalledWith('事件时间不能早于今天')
    expect(onImportSuccess).not.toHaveBeenCalled()
    expect(closeDialog).not.toHaveBeenCalled()
    expect(api.importing.value).toBe(false)

    calendarApi.create.mockReset()
    calendarApi.create.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('net'))
    await api.onImport()
    expect(elMessage.error).toHaveBeenCalledWith('已导入 1 场，后续导入中断')
  })

  it('stageLabel 随来源与 elapsed 切换；reset 清空全部中间状态', async () => {
    const { api } = mountExtract({ jobs: { value: [] } as never })

    api.elapsed.value = 0
    expect(api.stageLabel.value).toBe('正在分析原文…')
    api.elapsed.value = 4
    expect(api.stageLabel.value).toBe('正在提取日程…')

    api.sourceTab.value = 'file'
    api.elapsed.value = 0
    expect(api.stageLabel.value).toBe('正在读取文件…')
    api.elapsed.value = 3
    expect(api.stageLabel.value).toBe('正在识别文字…')
    api.elapsed.value = 7
    expect(api.stageLabel.value).toBe('正在提取日程…')

    api.step.value = 'preview'
    api.text.value = 'abc'
    api.warning.value = 'warn'
    api.rows.value = [
      {
        checked: true,
        title: 't',
        eventType: null,
        eventAt: '',
        eventMode: '',
        jobId: '',
        eventAtDerived: false,
        eventTypeMissing: true,
        eventAtMissing: true,
        duplicated: false,
        note: '',
      },
    ]

    api.reset()

    expect(api.step.value).toBe('input')
    expect(api.sourceTab.value).toBe('text')
    expect(api.text.value).toBe('')
    expect(api.rows.value).toEqual([])
    expect(api.warning.value).toBeNull()
    expect(api.elapsed.value).toBe(0)
  })
})
