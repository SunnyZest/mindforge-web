import { describe, expect, it } from 'vitest'

import { renderMarkdown } from './markdown'

/**
 * Markdown 是 AI 输出进 v-html 的唯一入口 —— 既守「表格 / 引用 / 分隔线不再露出原始符号」，
 * 也守「外部内容不能注入脚本」这条安全底线。
 */
describe('renderMarkdown', () => {
  it('空输入返回空串', () => {
    expect(renderMarkdown('')).toBe('')
  })

  it('GFM 表格渲染成真实 table，不再露出竖线与分隔行', () => {
    const html = renderMarkdown(
      '| 维度 | Redis | MySQL |\n| --- | --- | --- |\n| 定位 | 缓存 | 关系库 |\n| 持久化 | RDB/AOF | 默认持久化 |',
    )

    expect(html).toContain('<table>')
    expect(html).toContain('<th>维度</th>')
    expect(html).toContain('<th>Redis</th>')
    expect(html).toContain('<td>缓存</td>')
    expect(html).not.toContain('|')
    expect(html).not.toContain('---')
  })

  it('标题 / 列表 / 引用块 / 分隔线 / 行内代码都正常保留', () => {
    const html = renderMarkdown('### 小标题\n\n- 第一点\n- 第二点\n\n> 提示内容\n\n---\n\n用 `lock` 就行')

    expect(html).toContain('<h3>小标题</h3>')
    expect(html).toContain('<li>第一点</li>')
    expect(html).toContain('<blockquote>')
    expect(html).toContain('<hr>')
    expect(html).toContain('<code>lock</code>')
  })

  it('单换行转成 <br>（breaks: true），不把一段话挤成一行', () => {
    expect(renderMarkdown('第一行\n第二行')).toContain('第一行<br>第二行')
  })

  it('外链一律新窗口打开并带 noopener noreferrer', () => {
    const html = renderMarkdown('[官网](https://example.com)')

    expect(html).toContain('href="https://example.com"')
    expect(html).toContain('target="_blank"')
    expect(html).toContain('rel="noopener noreferrer"')
  })

  it('剥离 script 标签与事件属性（XSS）', () => {
    const html = renderMarkdown('前<script>alert(1)</script>后\n\n<img src=x onerror="alert(2)">')

    expect(html).not.toContain('<script')
    expect(html).not.toContain('onerror')
    expect(html).not.toContain('<img')
    expect(html).toContain('前后'.slice(0, 1))
  })

  it('javascript: 链接被清洗掉，不产生可点击的恶意 href', () => {
    const html = renderMarkdown('[点我](javascript:alert(1))')

    expect(html).not.toContain('javascript:')
    expect(html).not.toContain('onclick')
  })

  it('不在白名单里的 html 标签（iframe / style）被移除', () => {
    const html = renderMarkdown('<iframe src="https://evil.example"></iframe><style>body{display:none}</style>正常文本')

    expect(html).not.toContain('<iframe')
    expect(html).not.toContain('<style')
    expect(html).toContain('正常文本')
  })
})
