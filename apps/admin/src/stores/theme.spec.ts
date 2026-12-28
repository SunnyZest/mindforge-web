import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { beforeEach, describe, expect, it } from 'vitest'

import { useThemeStore } from './theme'

describe('useThemeStore（管理端，默认浅色，key = mf_admin_theme）', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    document.documentElement.removeAttribute('data-theme')
  })

  it('首次使用默认浅色：创建即同步 DOM 并写回 localStorage，不和用户端 key 混用', () => {
    localStorage.setItem('mf_user_theme_v2', 'dark')

    const theme = useThemeStore()

    expect(theme.mode).toBe('light')
    expect(theme.isDark).toBe(false)
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    expect(localStorage.getItem('mf_admin_theme')).toBe('light')
    // 管理端主题变化不会覆盖用户端的偏好
    expect(localStorage.getItem('mf_user_theme_v2')).toBe('dark')
  })

  it('toggle 在浅 / 深间切换并同步 DOM 与存储', async () => {
    const theme = useThemeStore()

    theme.toggle()
    expect(theme.mode).toBe('dark')
    expect(theme.isDark).toBe(true)
    await nextTick()
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    expect(localStorage.getItem('mf_admin_theme')).toBe('dark')
  })

  it('刷新后已存的值优先于默认浅色', () => {
    localStorage.setItem('mf_admin_theme', 'dark')

    const restored = useThemeStore()

    expect(restored.mode).toBe('dark')
    expect(restored.isDark).toBe(true)
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
  })
})
