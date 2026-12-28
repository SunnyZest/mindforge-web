import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'

import { applyTheme, persistTheme, readStoredTheme, type ThemeMode } from '@mindforge/shared'

/**
 * 用户端的主题（浅色 / 深色）—— **默认浅色（白色），用户可以自由切到深色**。
 *
 * ★ 读写逻辑在 `@mindforge/shared` 的 theme.ts 里，管理端用的是同一份。
 *   两端只有下面两个常量不同：
 *     管理端  mf_admin_theme     默认 light
 *     用户端  mf_user_theme_v2   默认 light
 *
 * ★ 为什么 key 带 v2：旧版本用户端默认深色，且首次访问就会把 dark 写进
 *   `mf_user_theme`；直接改默认值的话老访客仍会被旧存储锁在深色。
 *   换新 key 后所有人回到默认浅色，之后明确切换的偏好再记到新 key。
 *
 * ★ 落地的三个环节，缺一不可（漏一个就会出现「刷新时闪一下」或「切了不生效」）：
 *   ① index.html 里的外部脚本 —— 首屏渲染前挂 data-theme（防 FOUC）
 *   ② 这个 store —— 运行时的唯一真相
 *   ③ main.ts 里主动 useThemeStore() —— 保证进应用时它被创建过
 */

/** ⚠️ 必须和 public/theme-init.js 里的 key 一致，改一处要改两处 */
const STORAGE_KEY = 'mf_user_theme_v2'

/** 用户端默认浅色（与管理端一致） */
const DEFAULT_MODE: ThemeMode = 'light'

export const useThemeStore = defineStore('theme', () => {
  const mode = ref<ThemeMode>(readStoredTheme(STORAGE_KEY, DEFAULT_MODE))
  const isDark = computed(() => mode.value === 'dark')

  function set(next: ThemeMode): void {
    mode.value = next
  }

  function toggle(): void {
    mode.value = isDark.value ? 'light' : 'dark'
  }

  /**
   * 唯一的副作用出口：同步到 <html data-theme> 和 localStorage。
   * ⚠️ immediate 必须开 —— 刷新后 store 重建，得立刻把值挂回 DOM。
   */
  watch(
    mode,
    (next) => {
      applyTheme(next)
      persistTheme(STORAGE_KEY, next)
    },
    { immediate: true },
  )

  return { mode, isDark, set, toggle }
})
