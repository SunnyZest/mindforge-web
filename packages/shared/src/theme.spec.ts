import { describe, expect, it, vi } from 'vitest'

import { applyTheme, normalizeTheme, persistTheme, readStoredTheme, THEME_ATTR } from './theme'

/**
 * 两端共用的主题纯逻辑：脏值收敛、存储失败兜底、DOM 属性同步。
 * 两个端各自默认值不同（用户端深色 / 管理端浅色），都在各自 store 的 spec 里测。
 */
describe('shared/theme', () => {
  it('normalizeTheme 只认 light / dark（大小写敏感），其余一律回退 fallback', () => {
    expect(normalizeTheme('light')).toBe('light')
    expect(normalizeTheme('dark')).toBe('dark')
    expect(normalizeTheme('Light')).toBe('light')
    expect(normalizeTheme('DARK', 'light')).toBe('light')
    expect(normalizeTheme('', 'dark')).toBe('dark')
    expect(normalizeTheme(null, 'dark')).toBe('dark')
    expect(normalizeTheme(undefined)).toBe('light')
    expect(normalizeTheme(1)).toBe('light')
  })

  it('DOM 属性名固定为 data-theme（theme-dark.css / theme-light.css 靠它匹配）', () => {
    expect(THEME_ATTR).toBe('data-theme')
  })

  it('readStoredTheme：合法值直接采用，脏数据或未设置时用 fallback', () => {
    localStorage.setItem('theme:test', 'light')
    expect(readStoredTheme('theme:test', 'dark')).toBe('light')

    localStorage.setItem('theme:test', 'neon')
    expect(readStoredTheme('theme:test', 'dark')).toBe('dark')

    localStorage.removeItem('theme:test')
    expect(readStoredTheme('theme:test', 'dark')).toBe('dark')
  })

  it('存储不可用（隐私模式抛异常）时：读取回退默认值、写入静默失败不抛错', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError')
    })
    expect(readStoredTheme('theme:test', 'dark')).toBe('dark')

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })
    expect(() => persistTheme('theme:test', 'light')).not.toThrow()
  })

  it('applyTheme 把模式显式写到 <html data-theme>（浅色也写出来便于排查）', () => {
    applyTheme('dark')
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')

    applyTheme('light')
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
  })

  it('persistTheme 写入 localStorage', () => {
    persistTheme('theme:test', 'dark')
    expect(localStorage.getItem('theme:test')).toBe('dark')
  })
})
