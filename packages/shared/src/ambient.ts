/**
 * 动态环境背景与卡片聚光微交互
 *
 * 背景层只挂两团静态渐变光斑（动画纯 transform，无 blur）；鼠标监听仅用于卡片内流光。
 */

let initialized = false

export function setupAmbientBackground(): void {
  if (initialized || typeof window === 'undefined') return
  initialized = true

  const bg = document.createElement('div')
  bg.className = 'mf-ambient-bg'
  bg.setAttribute('aria-hidden', 'true')
  bg.innerHTML = `
    <div class="mf-ambient-blob mf-ambient-blob--1"></div>
    <div class="mf-ambient-blob mf-ambient-blob--2"></div>
  `
  document.body.prepend(bg)

  // 卡片内聚光：只在指针落在交互卡片上时更新坐标，用 rAF 合帧
  let rafId: number | null = null
  let pendingTarget: HTMLElement | null = null
  let lastX = 0
  let lastY = 0

  function flushCardSpotlight(): void {
    rafId = null
    if (!pendingTarget) return
    const rect = pendingTarget.getBoundingClientRect()
    pendingTarget.style.setProperty('--mouse-x', `${lastX - rect.left}px`)
    pendingTarget.style.setProperty('--mouse-y', `${lastY - rect.top}px`)
    pendingTarget = null
  }

  document.addEventListener(
    'pointermove',
    (e) => {
      const target = (e.target as HTMLElement | null)?.closest?.(
        '.mf-glass-card-interactive',
      ) as HTMLElement | null
      if (!target) return
      lastX = e.clientX
      lastY = e.clientY
      pendingTarget = target
      if (rafId === null) {
        rafId = requestAnimationFrame(flushCardSpotlight)
      }
    },
    { passive: true },
  )
}

if (typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setupAmbientBackground())
  } else {
    queueMicrotask(() => setupAmbientBackground())
  }
}