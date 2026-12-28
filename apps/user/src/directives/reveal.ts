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
  __mfRevealFallback__?: number
}

/**
 * 元素是否自带 backdrop-filter（玻璃材质）。
 *
 * 玻璃元素不做入场动画：transform 动画会把元素提升为独立合成层，
 * 而 backdrop-filter 层在截图/录屏（尤其鼠标移动触发重绘时）可能整层丢失，
 * 表现为「整块发白」。跳过动画让玻璃始终按普通图层绘制最稳。
 */
export function isGlassElement(el: HTMLElement): boolean {
  const style = window.getComputedStyle(el) as CSSStyleDeclaration & {
    webkitBackdropFilter?: string
  }
  const raw = style.backdropFilter || style.webkitBackdropFilter || ''
  return raw !== '' && raw !== 'none'
}

function normalize(val: RevealValue): Required<RevealOptions> {
  if (typeof val === 'number') {
    return { delay: val, duration: 620, direction: 'up', beam: false, threshold: 0.12 }
  }
  return {
    delay: val?.delay ?? 0,
    duration: val?.duration ?? 620,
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

  // 动画结束后清理播放类，避免残留的动画状态影响 hover transform 等交互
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

    // 玻璃元素（backdrop-filter）直接省略入场动画 —— 避免合成层在截图时整块丢失
    if (isGlassElement(el)) {
      return
    }

    /**
     * 已经在首屏里的元素直接播放，不挂 pending。
     *
     * ★ 这条是「截图 / 快速切页时整屏空白」的根因修复：
     *   pending 会先把内容设成 opacity: 0，等 IntersectionObserver 回调才显示。
     *   无头浏览器截图、页面刚挂载就截屏、或观察器回调被延后时，
     *   就会截到一片空白 —— 看起来像页面坏了。
     *   首屏内容没必要等滚动，挂载即显示更稳。
     */
    const rect = el.getBoundingClientRect()
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight
    const inFirstViewport = rect.top < viewportHeight && rect.bottom > 0

    if (inFirstViewport) {
      requestAnimationFrame(() => playReveal(el, opts))
      return
    }

    el.classList.add('mf-reveal-pending')
    if (opts.direction === 'left') {
      el.classList.add('mf-reveal-pending--left')
    }

    const reveal = (): void => {
      observer.disconnect()
      el.__mfRevealObserver__ = undefined
      if (el.__mfRevealFallback__ !== undefined) {
        window.clearTimeout(el.__mfRevealFallback__)
        el.__mfRevealFallback__ = undefined
      }
      requestAnimationFrame(() => playReveal(el, opts))
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          reveal()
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

    // 观察器偶发不回调时的兜底：接近视口的元素最多等 1.5 秒就显示，
    // 保证内容不会因为动画机制失效而永久不可见。
    if (rect.top < viewportHeight * 2) {
      el.__mfRevealFallback__ = window.setTimeout(reveal, 1500)
    }
  },

  unmounted(el: RevealElement) {
    el.__mfRevealObserver__?.disconnect()
    el.__mfRevealObserver__ = undefined
    if (el.__mfRevealFallback__ !== undefined) {
      window.clearTimeout(el.__mfRevealFallback__)
      el.__mfRevealFallback__ = undefined
    }
    if (el.__mfRevealTimer__ !== undefined) {
      window.clearTimeout(el.__mfRevealTimer__)
      el.__mfRevealTimer__ = undefined
    }
  },
}
