import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useSlowTask } from './useSlowTask'

function mountSlowTask() {
  let api!: ReturnType<typeof useSlowTask>
  const wrapper = mount(
    defineComponent({
      setup() {
        api = useSlowTask()
        return () => h('div')
      },
    }),
  )
  return { api, wrapper }
}

describe('useSlowTask（慢接口运行态 + 秒表）', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('run 期间 running=true 且每秒累计 elapsed，完成后复位并停表', async () => {
    vi.useFakeTimers()
    const { api } = mountSlowTask()
    let release!: (v: string) => void
    const task = vi.fn(
      () =>
        new Promise<string>((resolve) => {
          release = resolve
        }),
    )

    const pending = api.run(task)
    expect(api.running.value).toBe(true)
    expect(api.elapsed.value).toBe(0)

    await vi.advanceTimersByTimeAsync(2000)
    expect(api.elapsed.value).toBeGreaterThanOrEqual(2)

    release('done')
    await expect(pending).resolves.toBe('done')
    expect(api.running.value).toBe(false)

    const elapsedAfterDone = api.elapsed.value
    await vi.advanceTimersByTimeAsync(3000)
    expect(api.elapsed.value).toBe(elapsedAfterDone)
  })

  it('运行中重复触发：直接返回 undefined，不重复请求（防连点）', async () => {
    const { api } = mountSlowTask()
    let release!: (v: string) => void
    const task = vi.fn(
      () =>
        new Promise<string>((resolve) => {
          release = resolve
        }),
    )

    const first = api.run(task)
    const second = await api.run(vi.fn())

    expect(second).toBeUndefined()
    expect(task).toHaveBeenCalledTimes(1)

    release('ok')
    await expect(first).resolves.toBe('ok')
  })

  it('任务失败：异常原样抛给调用方、running 复位，之后可重试', async () => {
    const { api } = mountSlowTask()
    const err = new Error('AI 超时')

    await expect(api.run(() => Promise.reject(err))).rejects.toBe(err)
    expect(api.running.value).toBe(false)

    await expect(api.run(() => Promise.resolve('retry ok'))).resolves.toBe('retry ok')
  })

  it('组件卸载时清掉 interval，不再空跑秒表', async () => {
    vi.useFakeTimers()
    const { api, wrapper } = mountSlowTask()
    let release!: (v: string) => void
    const pending = api.run(
      () =>
        new Promise<string>((resolve) => {
          release = resolve
        }),
    )

    wrapper.unmount()
    const elapsedAtUnmount = api.elapsed.value
    await vi.advanceTimersByTimeAsync(3000)
    expect(api.elapsed.value).toBe(elapsedAtUnmount)

    release('x')
    await pending
  })
})
