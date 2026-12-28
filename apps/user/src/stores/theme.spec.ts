import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { beforeEach, describe, expect, it } from 'vitest'

import { useThemeStore } from './theme'

const KEY = 'mf_user_theme_v2'

describe('useThemeStore（用户端，默认浅色，key = mf_user_theme_v2）', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    document.documentElement.removeAttribute('data-theme')
  })

  it('首次使用默认浅色：创建即同步到 <html data-theme> 并写回 localStorage', () => {
    const theme = useThemeStore()

    expect(theme.mode).toBe('light')
    expect(theme.isDark).toBe(false)
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    expect(localStorage.getItem(KEY)).toBe('light')
  })

  it('旧版默认深色的 key 不再生效：老访客也回到默认浅色', () => {
    localStorage.setItem('mf_user_theme', 'dark')

    const theme = useThemeStore()

    expect(theme.mode).toBe('light')
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    expect(localStorage.getItem(KEY)).toBe('light')
  })

  it('toggle 在浅 / 深间切换并同步 DOM 与存储；set 可指定主题', async () => {
    const theme = useThemeStore()

    theme.toggle()
    expect(theme.mode).toBe('dark')
    expect(theme.isDark).toBe(true)
    // watch 默认异步 flush，等一拍再断言 DOM / 存储副作用
    await nextTick()
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    expect(localStorage.getItem(KEY)).toBe('dark')

    theme.toggle()
    expect(theme.mode).toBe('light')
    await nextTick()
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')

    theme.set('dark')
    expect(theme.mode).toBe('dark')
    await nextTick()
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
  })

  it('刷新后沿用已存的主题（不闪回默认浅色）', () => {
    localStorage.setItem(KEY, 'dark')

    const restored = useThemeStore()

    expect(restored.mode).toBe('dark')
    expect(restored.isDark).toBe(true)
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    expect(localStorage.getItem(KEY)).toBe('dark')
  })

  it('存储里是脏值时回退默认浅色', () => {
    localStorage.setItem(KEY, 'garbage')

    const store = useThemeStore()

    expect(store.mode).toBe('light')
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
  })
})
