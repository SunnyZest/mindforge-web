import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { isGlassElement, vReveal } from './reveal'

/**
 * v-reveal 对玻璃元素的豁免。
 *
 * 线上真踩过：搜索结果页 30 张玻璃卡片（backdrop-filter）做入场动画 + 鼠标聚光
 * 重绘，截图/录屏时整块玻璃层发白。修复是玻璃元素跳过入场动画（不产生独立合成层）。
 * 这里钉住：玻璃不挂 pending / 不建观察器；普通元素照常做视口动画。
 */

// Directive 可能是函数式或对象式，这里确定是对象式（有 mounted 钩子）
const revealDirective = vReveal as unknown as {
  mounted: (el: HTMLElement, binding: { value?: unknown }) => void
}
const mounted = revealDirective.mounted

class FakeIntersectionObserver {
  static instances: FakeIntersectionObserver[] = []
  observe = vi.fn()
  unobserve = vi.fn()
  disconnect = vi.fn()

  constructor(_callback: IntersectionObserverCallback) {
    FakeIntersectionObserver.instances.push(this)
  }
}

describe('v-reveal', () => {
  beforeEach(() => {
    FakeIntersectionObserver.instances = []
    vi.stubGlobal(
      'IntersectionObserver',
      FakeIntersectionObserver as unknown as typeof IntersectionObserver,
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('backdrop-filter 非 none 判为玻璃元素', () => {
    const el = document.createElement('div')
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({
      backdropFilter: 'blur(24px)',
    } as unknown as CSSStyleDeclaration)
    expect(isGlassElement(el)).toBe(true)
  })

  it('无 backdrop-filter 不算玻璃元素', () => {
    const el = document.createElement('div')
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({
      backdropFilter: 'none',
    } as unknown as CSSStyleDeclaration)
    expect(isGlassElement(el)).toBe(false)
  })

  it('玻璃元素跳过入场动画：不挂 pending、不建观察器', () => {
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({
      backdropFilter: 'blur(24px)',
    } as unknown as CSSStyleDeclaration)
    const el = document.createElement('div')

    mounted(el, { value: { duration: 400 } })

    expect(el.classList.contains('mf-reveal-pending')).toBe(false)
    expect(FakeIntersectionObserver.instances).toHaveLength(0)
  })

  it('普通元素照常挂 pending 并等待进入视口', () => {
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({
      backdropFilter: 'none',
    } as unknown as CSSStyleDeclaration)
    const el = document.createElement('div')
    vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({
      top: 3000,
      bottom: 3100,
    } as DOMRect)

    mounted(el, { value: { duration: 400 } })

    expect(el.classList.contains('mf-reveal-pending')).toBe(true)
    expect(FakeIntersectionObserver.instances).toHaveLength(1)
    expect(FakeIntersectionObserver.instances[0].observe).toHaveBeenCalledWith(el)
  })
})
