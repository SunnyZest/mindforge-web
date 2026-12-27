import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { BizError, type StructuredResume } from '@mindforge/shared'

import { elMessage, elMessageBox } from '@/test/helpers'

const { resumeApi } = vi.hoisted(() => ({
  resumeApi: { exportPdf: vi.fn() },
}))

vi.mock('@/api/resume', () => ({ resumeApi }))

import {
  escapeHtml,
  stableStringify,
  triggerDownload,
  useResumeExport,
} from './useResumeExport'

function makeResume(overrides: Partial<StructuredResume> = {}): StructuredResume {
  return {
    name: '张三',
    phone: '13800000000',
    email: 'zhangsan@example.com',
    location: '北京',
    targetPosition: 'Java 后端',
    summary: '三年后端经验',
    selfEvaluation: '踏实',
    yearsOfExperience: 3,
    education: [
      { school: '某大学', major: '软件工程', degree: '本科', startYear: 2019, endYear: 2023 },
    ],
    workExperience: [
      {
        company: '某公司',
        position: '后端开发',
        startDate: '2023-07',
        endDate: null,
        description: '负责订单系统',
      },
    ],
    projects: [
      {
        name: '秒杀系统',
        role: '核心开发',
        description: 'QPS 提升',
        techStack: ['Java', 'Redis'],
      },
    ],
    skills: [{ name: 'Java', type: null, proficiency: null, years: 3 }],
    certificates: ['CET-6'],
    ...overrides,
  }
}

describe('useResumeExport', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn(() => 'blob:mock-url'),
    })
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn(),
    })
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('纯函数', () => {
    it('stableStringify：对象键顺序不影响结果，数组顺序保留', () => {
      expect(stableStringify({ b: 1, a: 2 })).toBe('{"a":2,"b":1}')
      expect(stableStringify({ a: 2, b: 1 })).toBe('{"a":2,"b":1}')
      expect(stableStringify({ nested: { z: 1, a: [{ y: 1, x: 2 }] } })).toBe(
        '{"nested":{"a":[{"x":2,"y":1}],"z":1}}',
      )
      expect(stableStringify([1, 2])).not.toBe(stableStringify([2, 1]))
      expect(stableStringify('文本')).toBe('"文本"')
      expect(stableStringify(null)).toBe('null')
    })

    it('escapeHtml 转义五个特殊字符，空值返回空串（防止打印页被注入）', () => {
      expect(escapeHtml(`<a href="x" onclick='y'>&`)).toBe(
        '&lt;a href=&quot;x&quot; onclick=&#39;y&#39;&gt;&amp;',
      )
      expect(escapeHtml(null)).toBe('')
      expect(escapeHtml(undefined)).toBe('')
      expect(escapeHtml('')).toBe('')
    })
  })

  describe('缩放与未保存状态', () => {
    it('缩小/放大有边界（0.6 ~ 1.4），可重置为 1', () => {
      const exp = useResumeExport()
      expect(exp.zoomLevel.value).toBe(1)

      for (let i = 0; i < 10; i++) exp.zoomIn()
      expect(exp.zoomLevel.value).toBe(1.4)

      for (let i = 0; i < 20; i++) exp.zoomOut()
      expect(exp.zoomLevel.value).toBe(0.6)

      exp.resetZoom()
      expect(exp.zoomLevel.value).toBe(1)
    })

    it('initSnapshot 记录初始值；字段或标题变化判为 dirty，markSaved 后恢复干净', () => {
      const exp = useResumeExport()
      const resume = makeResume()
      exp.initSnapshot('我的简历', resume)
      expect(exp.isDirty('我的简历', resume)).toBe(false)

      // 打乱键顺序不算改过
      expect(exp.isDirty('我的简历', { ...resume })).toBe(false)

      expect(exp.isDirty('我的简历', { ...resume, name: '李四' })).toBe(true)
      expect(exp.isDirty('改过的标题', resume)).toBe(true)

      exp.markSaved('改过的标题', resume)
      expect(exp.isDirty('改过的标题', resume)).toBe(false)
      expect(exp.isDirty('我的简历', resume)).toBe(true)
    })
  })

  describe('exportPdf（服务端渲染 PDF）', () => {
    it('没有 resumeId 直接返回，不打接口', async () => {
      const exp = useResumeExport()
      await exp.exportPdf({ resumeId: '', title: 't', form: makeResume() })
      expect(resumeApi.exportPdf).not.toHaveBeenCalled()
      expect(exp.exporting.value).toBe(false)
    })

    it('内容未改动：直接导出，不弹保存确认，导出完成后触发下载并复位 exporting', async () => {
      vi.useFakeTimers()
      resumeApi.exportPdf.mockResolvedValueOnce({
        blob: new Blob(['pdf']),
        fileName: '张三-Java后端.pdf',
      })
      const exp = useResumeExport()
      const resume = makeResume()
      exp.initSnapshot('我的简历', resume)

      await exp.exportPdf({ resumeId: 12, title: '我的简历', form: resume })

      expect(elMessageBox.confirm).not.toHaveBeenCalled()
      expect(resumeApi.exportPdf).toHaveBeenCalledWith('12')
      expect(URL.createObjectURL).toHaveBeenCalledTimes(1)
      expect(HTMLAnchorElement.prototype.click).toHaveBeenCalledTimes(1)
      expect(exp.exporting.value).toBe(false)
      expect(document.querySelectorAll('a[download]')).toHaveLength(0)

      await vi.advanceTimersByTimeAsync(1000)
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-url')
    })

    it('有未保存修改：确认后先保存再导出；取消或保存失败都不导出', async () => {
      resumeApi.exportPdf.mockResolvedValue({ blob: new Blob(['pdf']), fileName: 'a.pdf' })
      const exp = useResumeExport()
      const resume = makeResume()
      exp.initSnapshot('我的简历', resume)
      const dirtyForm = { ...resume, name: '李四' }

      // 用户取消
      elMessageBox.confirm.mockRejectedValueOnce(new Error('cancel'))
      const save1 = vi.fn()
      await exp.exportPdf({
        resumeId: 'r1',
        title: '我的简历',
        form: dirtyForm,
        beforeExportSave: save1,
      })
      expect(save1).not.toHaveBeenCalled()
      expect(resumeApi.exportPdf).not.toHaveBeenCalled()

      // 保存失败
      elMessageBox.confirm.mockResolvedValueOnce('confirm')
      const save2 = vi.fn().mockResolvedValue(false)
      await exp.exportPdf({
        resumeId: 'r1',
        title: '我的简历',
        form: dirtyForm,
        beforeExportSave: save2,
      })
      expect(save2).toHaveBeenCalledTimes(1)
      expect(resumeApi.exportPdf).not.toHaveBeenCalled()

      // 保存成功 → 导出
      elMessageBox.confirm.mockResolvedValueOnce('confirm')
      const save3 = vi.fn().mockResolvedValue(true)
      await exp.exportPdf({
        resumeId: 'r1',
        title: '我的简历',
        form: dirtyForm,
        beforeExportSave: save3,
      })
      expect(elMessageBox.confirm).toHaveBeenCalledWith(
        '内容有未保存的修改，直接导出会得到上次保存的版本。是否先保存再导出？',
        '需要先保存',
        expect.objectContaining({ confirmButtonText: '保存并导出' }),
      )
      expect(save3).toHaveBeenCalledTimes(1)
      expect(resumeApi.exportPdf).toHaveBeenCalledWith('r1')
    })

    it('有未保存修改但没有保存回调：按当前内容直接导出（不弹确认）', async () => {
      resumeApi.exportPdf.mockResolvedValueOnce({ blob: new Blob(['pdf']), fileName: 'a.pdf' })
      const exp = useResumeExport()
      exp.initSnapshot('t', makeResume())

      await exp.exportPdf({ resumeId: 'r1', title: 't', form: makeResume({ name: '李四' }) })

      expect(elMessageBox.confirm).not.toHaveBeenCalled()
      expect(resumeApi.exportPdf).toHaveBeenCalledWith('r1')
    })

    it('导出失败：按 BizError / 通用错误提示，exporting 复位', async () => {
      resumeApi.exportPdf.mockRejectedValueOnce(new BizError(40001, '简历还没解析完成'))
      const exp = useResumeExport()
      await exp.exportPdf({ resumeId: 'r1', title: 't', form: makeResume() })
      expect(elMessage.error).toHaveBeenCalledWith('简历还没解析完成')
      expect(exp.exporting.value).toBe(false)

      resumeApi.exportPdf.mockRejectedValueOnce(new Error('network'))
      await exp.exportPdf({ resumeId: 'r1', title: 't', form: makeResume() })
      expect(elMessage.error).toHaveBeenCalledWith('导出失败，请稍后重试')
      expect(exp.exporting.value).toBe(false)
    })
  })

  describe('printResume（浏览器打印备用通道）', () => {
    it('弹窗被拦截时提示用户放开弹窗', () => {
      vi.spyOn(window, 'open').mockReturnValueOnce(null)
      const exp = useResumeExport()

      exp.printResume({ title: '我的简历', form: makeResume() })

      expect(elMessage.warning).toHaveBeenCalledWith(
        '浏览器拦截了弹出窗口，请允许本站弹窗后重试',
      )
    })

    it('生成可打印 HTML：用户输入全部转义、空模块不渲染，并自动调起打印', () => {
      const doc = { open: vi.fn(), write: vi.fn(), close: vi.fn() }
      vi.spyOn(window, 'open').mockReturnValueOnce({ document: doc } as unknown as Window)
      const exp = useResumeExport()
      const resume = makeResume({
        name: '<script>alert(1)</script>',
        summary: '总结了 <b>重点</b>',
        certificates: [],
        selfEvaluation: '',
        targetPosition: null,
      })

      exp.printResume({ title: 'title', form: resume })

      expect(window.open).toHaveBeenCalledWith('', '_blank', 'width=900,height=1100')
      const html = doc.write.mock.calls[0][0] as string
      expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
      expect(html).not.toContain('<script>alert(1)</script>')
      expect(html).toContain('个人总结')
      expect(html).toContain('&lt;b&gt;重点&lt;/b&gt;')
      expect(html).toContain('项目经历')
      expect(html).toContain('秒杀系统')
      expect(html).not.toContain('证书与奖项')
      expect(html).not.toContain('自我评价')
      expect(html).toContain('window.print()')
      expect(doc.open).toHaveBeenCalledTimes(1)
      expect(doc.close).toHaveBeenCalledTimes(1)
    })
  })

  describe('triggerDownload', () => {
    it('创建临时 <a download> 点击后移除，并延后释放 blob URL', async () => {
      vi.useFakeTimers()
      const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
      let href = ''
      let download = ''
      clickSpy.mockImplementation(function (this: HTMLAnchorElement) {
        href = this.href
        download = this.download
      })

      triggerDownload(new Blob(['pdf']), '我的简历.pdf')

      expect(href).toBe('blob:mock-url')
      expect(download).toBe('我的简历.pdf')
      expect(document.body.querySelectorAll('a').length).toBe(0)
      expect(URL.revokeObjectURL).not.toHaveBeenCalled()

      await vi.advanceTimersByTimeAsync(1000)
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-url')
    })
  })
})
