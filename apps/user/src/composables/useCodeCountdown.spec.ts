import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useCodeCountdown } from './useCodeCountdown'

function mountCountdown(seconds = 3) {
  let api!: ReturnType<typeof useCodeCountdown>
  const wrapper = mount(
    defineComponent({
      setup() {
        api = useCodeCountdown(seconds)
        return () => h('div')
      },
    }),
  )
  return { api, wrapper }
}

/** 验证码冷却倒计时：和后端 60 秒冷却规则配套，按钮不能点穿 */
describe('useCodeCountdown', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('start 后按秒递减到 0 自动停，counting 随 remaining 联动', async () => {
    vi.useFakeTimers()
    const { api } = mountCountdown(3)

    expect(api.remaining.value).toBe(0)
    expect(api.counting.value).toBe(false)

    api.start()
    expect(api.remaining.value).toBe(3)
    expect(api.counting.value).toBe(true)

    await vi.advanceTimersByTimeAsync(1000)
    expect(api.remaining.value).toBe(2)
    await vi.advanceTimersByTimeAsync(1000)
    expect(api.remaining.value).toBe(1)
    await vi.advanceTimersByTimeAsync(1000)
    expect(api.remaining.value).toBe(0)
    expect(api.counting.value).toBe(false)

    // 归零后不再继续减成负数
    await vi.advanceTimersByTimeAsync(5000)
    expect(api.remaining.value).toBe(0)
  })

  it('冷却中重复 start：重置秒数而不是叠加定时器（不会掉得飞快）', async () => {
    vi.useFakeTimers()
    const { api } = mountCountdown(3)

    api.start()
    await vi.advanceTimersByTimeAsync(1000)
    expect(api.remaining.value).toBe(2)

    api.start()
    expect(api.remaining.value).toBe(3)
    await vi.advanceTimersByTimeAsync(1000)
    expect(api.remaining.value).toBe(2)
  })

  it('组件卸载后清掉定时器', async () => {
    vi.useFakeTimers()
    const { api, wrapper } = mountCountdown(3)

    api.start()
    wrapper.unmount()
    await vi.advanceTimersByTimeAsync(5000)

    expect(api.remaining.value).toBe(3)
    expect(api.counting.value).toBe(true)
  })
})
