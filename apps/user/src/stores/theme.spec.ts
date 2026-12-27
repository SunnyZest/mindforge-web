import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { beforeEach, describe, expect, it } from 'vitest'

import { useThemeStore } from './theme'

describe('useThemeStore（用户端，默认深色，key = mf_user_theme）', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    document.documentElement.removeAttribute('data-theme')
  })

  it('首次使用默认深色：创建即同步到 <html data-theme> 并写回 localStorage', () => {
    const theme = useThemeStore()

    expect(theme.mode).toBe('dark')
    expect(theme.isDark).toBe(true)
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    expect(localStorage.getItem('mf_user_theme')).toBe('dark')
  })

  it('toggle 在深 / 浅间切换并同步 DOM 与存储；set 可指定主题', async () => {
    const theme = useThemeStore()

    theme.toggle()
    expect(theme.mode).toBe('light')
    expect(theme.isDark).toBe(false)
    // watch 默认异步 flush，等一拍再断言 DOM / 存储副作用
    await nextTick()
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    expect(localStorage.getItem('mf_user_theme')).toBe('light')

    theme.toggle()
    expect(theme.mode).toBe('dark')
    await nextTick()
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')

    theme.set('light')
    expect(theme.mode).toBe('light')
    await nextTick()
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
  })

  it('刷新后沿用已存的主题（不闪回默认深色）', () => {
    localStorage.setItem('mf_user_theme', 'light')

    const restored = useThemeStore()

    expect(restored.mode).toBe('light')
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    expect(localStorage.getItem('mf_user_theme')).toBe('light')
  })

  it('存储里是脏值时回退默认深色', () => {
    localStorage.setItem('mf_user_theme', 'garbage')

    const store = useThemeStore()

    expect(store.mode).toBe('dark')
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
  })
})
