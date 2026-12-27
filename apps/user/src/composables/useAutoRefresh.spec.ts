import { defineComponent, h, nextTick, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useAutoRefresh, type UseAutoRefreshOptions } from './useAutoRefresh'

/** 在真实组件作用域里跑 composable：定时器 / visibilitychange 监听 / onScopeDispose 都要有宿主 */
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

describe('useAutoRefresh（处理中任务的自动轮询）', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    setHidden(false)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('按间隔轮询；数据不再需要刷新时自动停止，不再打后端', async () => {
    const pending = ref(true)
    const onRefresh = vi.fn().mockResolvedValue(undefined)
    mountAutoRefresh({
      interval: 1000,
      shouldContinue: () => pending.value,
      onRefresh,
    })

    expect(onRefresh).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1000)
    expect(onRefresh).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(1000)
    expect(onRefresh).toHaveBeenCalledTimes(2)

    pending.value = false
    await nextTick()
    await vi.advanceTimersByTimeAsync(5000)
    expect(onRefresh).toHaveBeenCalledTimes(2)
  })

  it('安全阀：达到 maxRounds 后停住并置 exhausted，resume() 清轮数继续', async () => {
    const onRefresh = vi.fn().mockResolvedValue(undefined)
    const { api } = mountAutoRefresh({
      interval: 1000,
      maxRounds: 2,
      shouldContinue: () => true,
      onRefresh,
    })

    await vi.advanceTimersByTimeAsync(1000)
    expect(onRefresh).toHaveBeenCalledTimes(1)

    // 第 2 轮先撞到上限就停，不再发请求
    await vi.advanceTimersByTimeAsync(1000)
    expect(api.exhausted.value).toBe(true)
    expect(api.active.value).toBe(false)
    expect(onRefresh).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(5000)
    expect(onRefresh).toHaveBeenCalledTimes(1)

    api.resume()
    await nextTick()
    expect(api.exhausted.value).toBe(false)
    await vi.advanceTimersByTimeAsync(1000)
    expect(onRefresh).toHaveBeenCalledTimes(2)
  })

  it('上一次刷新还没回来：本轮跳过，不并发堆积', async () => {
    let release!: () => void
    const onRefresh = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          release = resolve
        }),
    )
    mountAutoRefresh({
      interval: 1000,
      shouldContinue: () => true,
      onRefresh,
    })

    await vi.advanceTimersByTimeAsync(1000)
    expect(onRefresh).toHaveBeenCalledTimes(1)

    // 上一轮还挂着，时间继续走也不该再打
    await vi.advanceTimersByTimeAsync(5000)
    expect(onRefresh).toHaveBeenCalledTimes(1)

    release()
    await Promise.resolve()
    await vi.advanceTimersByTimeAsync(1000)
    expect(onRefresh).toHaveBeenCalledTimes(2)
  })

  it('页面切到后台不发请求；切回前台立即补一次', async () => {
    const onRefresh = vi.fn().mockResolvedValue(undefined)
    mountAutoRefresh({
      interval: 1000,
      shouldContinue: () => true,
      onRefresh,
    })

    setHidden(true)
    document.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(0)
    await vi.advanceTimersByTimeAsync(3000)
    expect(onRefresh).not.toHaveBeenCalled()

    setHidden(false)
    document.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(0)
    expect(onRefresh).toHaveBeenCalledTimes(1)
  })

  it('用户关掉开关立即停；重新打开恢复轮询', async () => {
    const onRefresh = vi.fn().mockResolvedValue(undefined)
    const { api } = mountAutoRefresh({
      interval: 1000,
      shouldContinue: () => true,
      onRefresh,
    })

    api.enabled.value = false
    await nextTick()
    await vi.advanceTimersByTimeAsync(3000)
    expect(onRefresh).not.toHaveBeenCalled()

    api.enabled.value = true
    await nextTick()
    await vi.advanceTimersByTimeAsync(1000)
    expect(onRefresh).toHaveBeenCalledTimes(1)
  })

  it('组件卸载后：定时器与 visibilitychange 监听都清掉', async () => {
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
