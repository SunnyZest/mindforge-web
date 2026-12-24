/**
 * Markdown 渲染（AI 对话回答、面试报告）。
 *
 * 之前是手写的极简子集（只认标题 / 列表 / 加粗 / 行内代码），模型输出表格、
 * 引用块、分隔线、代码块时会原样露出 `|`、`>`、`---`。现在改用 marked + DOMPurify：
 *   - marked 负责完整 GFM 语法：标题 / 段落 / 列表 / 表格 / 引用 / 代码块 / 分隔线 / 链接；
 *   - DOMPurify 负责消毒 —— 模型输出属于外部内容，直接丢进 `v-html` 会有 XSS，
 *     只保留白名单里的标签和属性，并强制外链新窗口打开。
 *
 * ⚠️⚠️ 安全底线：任何情况下都不能把未经 DOMPurify 消毒的 HTML 交给 `v-html`。
 *
 * 说明：回答风格已在提示词里要求「纯文本、不用 Markdown 符号」，这里负责兜底 ——
 * 历史消息、管理端自定义提示词或模型偶发输出的 Markdown 仍能正确显示，而不是露出一堆符号。
 */
import DOMPurify from 'dompurify'
import { marked } from 'marked'

marked.setOptions({ gfm: true, breaks: true })

const ALLOWED_TAGS = [
  'p',
  'br',
  'hr',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'strong',
  'em',
  'del',
  'ul',
  'ol',
  'li',
  'blockquote',
  'code',
  'pre',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'a',
  'span',
  'input',
]

const ALLOWED_ATTR = [
  'href',
  'title',
  'target',
  'rel',
  'class',
  'align',
  'colspan',
  'rowspan',
  'start',
  'type',
  'checked',
  'disabled',
]

let hooksInstalled = false

function ensureHooks(): void {
  if (hooksInstalled) return
  hooksInstalled = true
  // 外链一律新窗口打开，且不带 referrer / opener
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'A') {
      node.setAttribute('target', '_blank')
      node.setAttribute('rel', 'noopener noreferrer')
    }
  })
}

export function renderMarkdown(text: string): string {
  if (!text) return ''
  ensureHooks()
  const html = marked.parse(text, { async: false, gfm: true, breaks: true }) as string
  return DOMPurify.sanitize(html, { ALLOWED_TAGS, ALLOWED_ATTR })
}
