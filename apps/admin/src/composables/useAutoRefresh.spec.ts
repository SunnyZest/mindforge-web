import { defineComponent, h, nextTick, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useAutoRefresh, type UseAutoRefreshOptions } from './useAutoRefresh'

/**
 * 管理端这份 useAutoRefresh 和用户端是两份拷贝（注释里写明「改一边记得改另一边」）。
 * 这里单独钉住管理端这份的核心行为 —— 任何一边被改坏，CI 都能报出来。
 */
function mountAutoRefresh(options: UseAutoRefreshOptions) {
  let api!: ReturnType<typeof useAutoRefresh>
  const wrapper = mount(
    defineComponent({
      setup() {
        api = useAutoRefresh(options)
        return () => h('div')
      },
    }),
  )
  return { api, wrapper }
}

function setHidden(hidden: boolean): void {
  Object.defineProperty(document, 'hidden', { configurable: true, value: hidden })
}

describe('useAutoRefresh（管理端）', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    setHidden(false)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('数据还需要刷新时按间隔轮询；条件不再满足自动停', async () => {
    const pending = ref(true)
    const shouldContinue = () => pending.value
    const onRefresh = vi.fn().mockResolvedValue(undefined)
    mountAutoRefresh({ interval: 1000, shouldContinue, onRefresh })

    await vi.advanceTimersByTimeAsync(1000)
    await vi.advanceTimersByTimeAsync(1000)
    expect(onRefresh).toHaveBeenCalledTimes(2)

    pending.value = false
    await nextTick()
    await vi.advanceTimersByTimeAsync(5000)
    expect(onRefresh).toHaveBeenCalledTimes(2)
  })

  it('达到 maxRounds 停住并置 exhausted；resume 后可继续', async () => {
    const onRefresh = vi.fn().mockResolvedValue(undefined)
    const { api } = mountAutoRefresh({
      interval: 1000,
      maxRounds: 2,
      shouldContinue: () => true,
      onRefresh,
    })

    await vi.advanceTimersByTimeAsync(1000)
    await vi.advanceTimersByTimeAsync(1000)
    expect(api.exhausted.value).toBe(true)
    expect(onRefresh).toHaveBeenCalledTimes(1)

    api.resume()
    await nextTick()
    await vi.advanceTimersByTimeAsync(1000)
    expect(onRefresh).toHaveBeenCalledTimes(2)
  })

  it('上一次刷新未回来时跳过本轮；切后台不请求，回前台立刻补一次', async () => {
    let release!: () => void
    const onRefresh = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<void>((resolve) => {
            release = resolve
          }),
      )
      .mockResolvedValue(undefined)
    mountAutoRefresh({ interval: 1000, shouldContinue: () => true, onRefresh })

    await vi.advanceTimersByTimeAsync(1000)
    expect(onRefresh).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(3000)
    expect(onRefresh).toHaveBeenCalledTimes(1)

    release()
    await Promise.resolve()
    await vi.advanceTimersByTimeAsync(1000)
    expect(onRefresh).toHaveBeenCalledTimes(2)

    setHidden(true)
    document.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(3000)
    expect(onRefresh).toHaveBeenCalledTimes(2)

    setHidden(false)
    document.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(0)
    expect(onRefresh).toHaveBeenCalledTimes(3)
  })

  it('组件卸载后定时器与 visibilitychange 监听都被清掉', async () => {
    const onRefresh = vi.fn().mockResolvedValue(undefined)
    const { wrapper } = mountAutoRefresh({
      interval: 1000,
      shouldContinue: () => true,
      onRefresh,
    })

    wrapper.unmount()
    await vi.advanceTimersByTimeAsync(5000)
    document.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(0)
    expect(onRefresh).not.toHaveBeenCalled()
  })
})
