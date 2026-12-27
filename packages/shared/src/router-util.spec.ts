import { afterEach, describe, expect, it, vi } from 'vitest'

import { lazyView } from './router-util'

describe('lazyView', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('首次加载成功直接返回结果，不多调', async () => {
    const loader = vi.fn().mockResolvedValue({ default: 'page' })

    await expect(lazyView(loader, 2, 10)()).resolves.toEqual({ default: 'page' })
    expect(loader).toHaveBeenCalledTimes(1)
  })

  it('分包拉取失败后会按次数重试，第三次成功', async () => {
    vi.useFakeTimers()
    const loader = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error('chunk failed'))
      .mockRejectedValueOnce(new Error('chunk failed'))
      .mockResolvedValue('loaded')

    const result = lazyView(loader, 2, 10)()
    await vi.advanceTimersByTimeAsync(10)
    await vi.advanceTimersByTimeAsync(10)

    await expect(result).resolves.toBe('loaded')
    expect(loader).toHaveBeenCalledTimes(3)
  })

  it('重试次数用尽后把最后一次错误抛出去', async () => {
    vi.useFakeTimers()
    const loader = vi.fn<() => Promise<string>>().mockRejectedValue(new Error('still down'))

    const result = lazyView(loader, 2, 10)()
    const assertion = expect(result).rejects.toThrow('still down')
    await vi.advanceTimersByTimeAsync(10)
    await vi.advanceTimersByTimeAsync(10)

    await assertion
    expect(loader).toHaveBeenCalledTimes(3)
  })
})
