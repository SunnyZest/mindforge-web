import { ref } from 'vue'
import { BizError, type StructuredResume } from '@mindforge/shared'
import { resumeApi } from '@/api/resume'

/**
 * 键名排序后再序列化 —— 否则对象键顺序不同会造成「值一样但判成改过」
 */
export function stableStringify(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`
  }
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>
    return `{${Object.keys(obj)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`)
      .join(',')}}`
  }
  return JSON.stringify(value) ?? 'null'
}

export function escapeHtml(str: string | null | undefined): string {
  if (!str) return ''
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** 用临时 object URL 触发浏览器下载 */
export function triggerDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  // 立刻 revoke 会让部分浏览器取消下载，延后一拍再释放
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function useResumeExport() {
  const exporting = ref(false)
  const zoomLevel = ref(1)
  const savedSnapshot = ref('')

  function snapshotOf(title: string, form: StructuredResume): string {
    return stableStringify({ title, form })
  }

  function initSnapshot(title: string, form: StructuredResume): void {
    savedSnapshot.value = snapshotOf(title, form)
  }

  function isDirty(title: string, form: StructuredResume): boolean {
    return snapshotOf(title, form) !== savedSnapshot.value
  }

  function markSaved(title: string, form: StructuredResume): void {
    savedSnapshot.value = snapshotOf(title, form)
  }

  function zoomIn(): void {
    if (zoomLevel.value < 1.4) {
      zoomLevel.value = Math.round((zoomLevel.value + 0.1) * 10) / 10
    }
  }

  function zoomOut(): void {
    if (zoomLevel.value > 0.6) {
      zoomLevel.value = Math.round((zoomLevel.value - 0.1) * 10) / 10
    }
  }

  function resetZoom(): void {
    zoomLevel.value = 1
  }

  /**
   * 导出 PDF —— 走服务端渲染（`GET /app/resumes/{id}/export`）。
   */
  async function exportPdf(options: {
    resumeId: string | number
    title: string
    form: StructuredResume
    beforeExportSave?: () => Promise<boolean>
  }): Promise<void> {
    const { resumeId, title, form, beforeExportSave } = options
    if (!resumeId) return

    if (isDirty(title, form) && beforeExportSave) {
      try {
        await ElMessageBox.confirm(
          '内容有未保存的修改，直接导出会得到上次保存的版本。是否先保存再导出？',
          '需要先保存',
          { confirmButtonText: '保存并导出', cancelButtonText: '取消', type: 'warning' },
        )
      } catch {
        return // 用户取消
      }
      const saveOk = await beforeExportSave()
      if (!saveOk) return
    }

    exporting.value = true
    try {
      const { blob, fileName } = await resumeApi.exportPdf(String(resumeId))
      triggerDownload(blob, fileName)
    } catch (e) {
      ElMessage.error(e instanceof BizError ? e.message : '导出失败，请稍后重试')
    } finally {
      exporting.value = false
    }
  }

  /**
   * 打印 / 另存为 PDF —— 浏览器打印通道备用路径
   */
  function printResume(options: {
    title: string
    form: StructuredResume
  }): void {
    const { title, form: s } = options
    const docTitle = escapeHtml(s.name || title || '个人简历')
    const contactItems = [
      s.targetPosition ? `意向岗位：${escapeHtml(s.targetPosition)}` : '',
      s.phone ? escapeHtml(s.phone) : '',
      s.email ? escapeHtml(s.email) : '',
      s.location ? escapeHtml(s.location) : '',
      s.yearsOfExperience !== null && s.yearsOfExperience !== undefined
        ? `${s.yearsOfExperience}年经验`
        : '',
    ].filter(Boolean)

    const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <title>${docTitle}${s.targetPosition ? ' - ' + escapeHtml(s.targetPosition) : ''}</title>
  <style>
    @page { size: A4; margin: 14mm 16mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
      font-size: 10.5pt;
      line-height: 1.58;
      color: #1f2329;
      background: #fff;
    }
    .header {
      border-bottom: 2px solid #1f2329;
      padding-bottom: 10px;
      margin-bottom: 14px;
    }
    .header h1 {
      margin: 0 0 6px;
      font-size: 20pt;
      font-weight: 700;
      letter-spacing: 0.5px;
    }
    .header .meta {
      font-size: 9.5pt;
      color: #4e5969;
    }
    .sec {
      margin-bottom: 14px;
    }
    .sec-title {
      margin: 0 0 8px;
      padding-bottom: 3px;
      font-size: 11.5pt;
      font-weight: 700;
      color: #1d2129;
      border-bottom: 1px solid #d9d9d9;
      letter-spacing: 0.5px;
    }
    .entry {
      margin-bottom: 10px;
      page-break-inside: avoid;
    }
    .entry-head {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      font-weight: 600;
      font-size: 10.5pt;
    }
    .entry-sub {
      font-size: 9.5pt;
      color: #4e5969;
      margin: 2px 0 4px;
    }
    .entry-desc {
      margin: 0;
      white-space: pre-wrap;
      font-size: 10pt;
      color: #272e3b;
    }
    .skills {
      font-size: 10pt;
      color: #272e3b;
    }
    .cert-list {
      margin: 0;
      padding-left: 18px;
      font-size: 10pt;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>${docTitle}</h1>
    <div class="meta">${contactItems.join(' &nbsp;|&nbsp; ')}</div>
  </div>
  ${
    s.summary
      ? `<div class="sec"><h2 class="sec-title">个人总结</h2><p class="entry-desc">${escapeHtml(s.summary)}</p></div>`
      : ''
  }
  ${
    s.skills.length
      ? `<div class="sec"><h2 class="sec-title">专业技能</h2><div class="skills">${s.skills.map((k) => escapeHtml(k.name)).join(' &nbsp;·&nbsp; ')}</div></div>`
      : ''
  }
  ${
    s.workExperience.length
      ? `<div class="sec"><h2 class="sec-title">工作经历</h2>${s.workExperience
          .map(
            (w) => `<div class="entry">
          <div class="entry-head">
            <span>${escapeHtml(w.company)}${w.position ? ' · ' + escapeHtml(w.position) : ''}</span>
            <span>${escapeHtml(w.startDate)} ~ ${escapeHtml(w.endDate || '至今')}</span>
          </div>
          ${w.description ? `<p class="entry-desc">${escapeHtml(w.description)}</p>` : ''}
        </div>`,
          )
          .join('')}</div>`
      : ''
  }
  ${
    s.projects.length
      ? `<div class="sec"><h2 class="sec-title">项目经历</h2>${s.projects
          .map(
            (p) => `<div class="entry">
          <div class="entry-head">
            <span>${escapeHtml(p.name)}${p.role ? ' · ' + escapeHtml(p.role) : ''}</span>
            <span>${p.techStack?.length ? escapeHtml(p.techStack.join(' / ')) : ''}</span>
          </div>
          ${p.description ? `<p class="entry-desc">${escapeHtml(p.description)}</p>` : ''}
        </div>`,
          )
          .join('')}</div>`
      : ''
  }
  ${
    s.education.length
      ? `<div class="sec"><h2 class="sec-title">教育经历</h2>${s.education
          .map(
            (e) => `<div class="entry">
          <div class="entry-head">
            <span>${escapeHtml(e.school)} · ${[e.major, e.degree].filter(Boolean).map(escapeHtml).join(' · ')}</span>
            <span>${e.startYear ?? ''}${e.endYear ? ' ~ ' + e.endYear : ''}</span>
          </div>
        </div>`,
          )
          .join('')}</div>`
      : ''
  }
  ${
    s.certificates.length
      ? `<div class="sec"><h2 class="sec-title">证书与奖项</h2><ul class="cert-list">${s.certificates.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ul></div>`
      : ''
  }
  ${
    s.selfEvaluation
      ? `<div class="sec"><h2 class="sec-title">自我评价</h2><p class="entry-desc">${escapeHtml(s.selfEvaluation)}</p></div>`
      : ''
  }
  <script>
    window.onload = function() {
      setTimeout(function() { window.print(); }, 150);
    };
  <\/script>
</body>
</html>`

    const win = window.open('', '_blank', 'width=900,height=1100')
    if (!win) {
      ElMessage.warning('浏览器拦截了弹出窗口，请允许本站弹窗后重试')
      return
    }
    win.document.open()
    win.document.write(html)
    win.document.close()
  }

  return {
    exporting,
    zoomLevel,
    savedSnapshot,
    snapshotOf,
    initSnapshot,
    isDirty,
    markSaved,
    zoomIn,
    zoomOut,
    resetZoom,
    exportPdf,
    printResume,
  }
}
