import type { Directive, DirectiveBinding } from 'vue'

export interface RevealOptions {
  /** 错峰延迟（毫秒），默认 0 */
  delay?: number
  /** 动画时长（毫秒），默认 780 */
  duration?: number
  /** 入场方向：up（默认上浮） / left（列表行左滑） */
  direction?: 'up' | 'left'
  /** 入场时是否在卡片顶部触发一道 1px 流光扫边 */
  beam?: boolean
  /** 视口触发阈值，默认 0.12 */
  threshold?: number
}

type RevealValue = number | RevealOptions | undefined

interface RevealElement extends HTMLElement {
  __mfRevealObserver__?: IntersectionObserver
  __mfRevealTimer__?: number
}

function normalize(val: RevealValue): Required<RevealOptions> {
  if (typeof val === 'number') {
    return { delay: val, duration: 780, direction: 'up', beam: false, threshold: 0.12 }
  }
  return {
    delay: val?.delay ?? 0,
    duration: val?.duration ?? 780,
    direction: val?.direction ?? 'up',
    beam: val?.beam ?? false,
    threshold: val?.threshold ?? 0.12,
  }
}

function playReveal(el: RevealElement, opts: Required<RevealOptions>): void {
  const pendingClass = opts.direction === 'left' ? 'mf-reveal-pending--left' : 'mf-reveal-pending'
  const playClass = opts.direction === 'left' ? 'mf-reveal-play--left' : 'mf-reveal-play'

  el.style.setProperty('--mf-reveal-delay', `${opts.delay}ms`)
  el.style.setProperty('--mf-reveal-dur', `${opts.duration}ms`)

  el.classList.remove('mf-reveal-pending', pendingClass)
  el.classList.add(playClass)
  if (opts.beam) {
    el.classList.add('mf-beam-play')
  }

  // 动画结束后清理播放类，释放 will-change，避免影响 backdrop-filter 与 hover transform
  const cleanup = () => {
    el.classList.remove(playClass)
    if (opts.beam) {
      el.classList.remove('mf-beam-play')
    }
    if (el.__mfRevealTimer__ !== undefined) {
      window.clearTimeout(el.__mfRevealTimer__)
      el.__mfRevealTimer__ = undefined
    }
  }

  const totalMs = opts.delay + (opts.beam ? Math.max(opts.duration, 1380) : opts.duration) + 80
  el.__mfRevealTimer__ = window.setTimeout(cleanup, totalMs)
}

/**
 * `v-reveal`：Linear 级滚动视口渐现指令。
 *
 * 用法：
 *   `<section v-reveal>`
 *   `<div v-reveal="120">`
 *   `<div v-reveal="{ delay: 160, beam: true }">`
 */
export const vReveal: Directive<RevealElement, RevealValue> = {
  mounted(el: RevealElement, binding: DirectiveBinding<RevealValue>) {
    const opts = normalize(binding.value)

    // 无障碍降级或不支持 IntersectionObserver：直接呈现
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduced || typeof IntersectionObserver === 'undefined') {
      return
    }

    el.classList.add('mf-reveal-pending')
    if (opts.direction === 'left') {
      el.classList.add('mf-reveal-pending--left')
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          observer.disconnect()
          el.__mfRevealObserver__ = undefined
          requestAnimationFrame(() => playReveal(el, opts))
          break
        }
      },
      {
        threshold: opts.threshold,
        rootMargin: '0px 0px -32px 0px',
      },
    )

    el.__mfRevealObserver__ = observer
    observer.observe(el)
  },

  unmounted(el: RevealElement) {
    el.__mfRevealObserver__?.disconnect()
    el.__mfRevealObserver__ = undefined
    if (el.__mfRevealTimer__ !== undefined) {
      window.clearTimeout(el.__mfRevealTimer__)
      el.__mfRevealTimer__ = undefined
    }
  },
}
