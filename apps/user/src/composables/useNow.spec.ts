import { defineComponent, h, type Ref } from 'vue'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { formatToday, greetingFor, relativeDayLabel, useNow } from './useNow'

function mountNow(intervalMs?: number) {
  let now!: Ref<Date>
  const wrapper = mount(
    defineComponent({
      setup() {
        now = useNow(intervalMs)
        return () => h('div')
      },
    }),
  )
  return { now, wrapper }
}

function at(year: number, month: number, day: number, hour = 0, minute = 0): Date {
  return new Date(year, month - 1, day, hour, minute, 0)
}

describe('useNow 的纯函数', () => {
  it('greetingFor：按时段边界切换问候语', () => {
    expect(greetingFor(at(2026, 12, 27, 0))).toBe('夜深了')
    expect(greetingFor(at(2026, 12, 27, 5, 59))).toBe('夜深了')
    expect(greetingFor(at(2026, 12, 27, 6, 0))).toBe('早上好')
    expect(greetingFor(at(2026, 12, 27, 8, 59))).toBe('早上好')
    expect(greetingFor(at(2026, 12, 27, 9, 0))).toBe('上午好')
    expect(greetingFor(at(2026, 12, 27, 11, 59))).toBe('上午好')
    expect(greetingFor(at(2026, 12, 27, 12, 0))).toBe('中午好')
    expect(greetingFor(at(2026, 12, 27, 13, 59))).toBe('中午好')
    expect(greetingFor(at(2026, 12, 27, 14, 0))).toBe('下午好')
    expect(greetingFor(at(2026, 12, 27, 17, 59))).toBe('下午好')
    expect(greetingFor(at(2026, 12, 27, 18, 0))).toBe('晚上好')
    expect(greetingFor(at(2026, 12, 27, 23, 59))).toBe('晚上好')
  })

  it('formatToday：输出「M 月 D 日 · 周X」', () => {
    // 2026-12-27 是周日；2027-01-04 是周一
    expect(formatToday(at(2026, 12, 27))).toBe('12 月 27 日 · 周日')
    expect(formatToday(at(2027, 1, 4))).toBe('1 月 4 日 · 周一')
  })

  it('relativeDayLabel：今天 / 明天 / 后天 按自然日判断，其余给 M/D', () => {
    const now = at(2026, 12, 27, 23, 30)
    expect(relativeDayLabel(at(2026, 12, 27, 0, 5), now)).toBe('今天')
    expect(relativeDayLabel(at(2026, 12, 28, 14, 0), now)).toBe('明天')
    expect(relativeDayLabel(at(2026, 12, 29, 9, 0), now)).toBe('后天')
    expect(relativeDayLabel(at(2027, 1, 5, 9, 0), now)).toBe('1/5')
    expect(relativeDayLabel(at(2026, 12, 26, 9, 0), now)).toBe('12/26')
    // 跨月：1 月 31 日的明天是 2 月 1 日
    expect(relativeDayLabel(at(2027, 2, 1, 8, 0), at(2027, 1, 31, 22, 0))).toBe('明天')
  })
})

describe('useNow', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' })
  })

  it('挂载即有当前时间，按间隔刷新；切回前台时立即补一次，不等下一个间隔', async () => {
    vi.setSystemTime(at(2026, 12, 27, 10, 0))
    const base = Date.now()
    const { now } = mountNow(60_000)

    expect(now.value.getTime()).toBe(base)

    await vi.advanceTimersByTimeAsync(5000)
    // 还没到刷新间隔，时间保持挂载时的值（不是每次读都 new Date）
    expect(now.value.getTime()).toBe(base)

    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' })
    document.dispatchEvent(new Event('visibilitychange'))
    expect(now.value.getTime()).toBe(base)

    // 从后台切回前台：立即同步，不等下一个 60s
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' })
    document.dispatchEvent(new Event('visibilitychange'))
    expect(now.value.getTime()).toBe(base + 5000)

    // 原定间隔到点后照常刷新
    await vi.advanceTimersByTimeAsync(60_000)
    expect(now.value.getTime()).toBe(base + 60_000)
  })

  it('卸载后清掉定时器并移除 visibilitychange 监听', async () => {
    vi.setSystemTime(at(2026, 12, 27, 10, 0))
    // 该用例里切换系统时间只用来判断「有没有再刷新」，与间隔无关
    const { now, wrapper } = mountNow(1000)
    const before = now.value.getTime()

    wrapper.unmount()
    vi.setSystemTime(at(2026, 12, 27, 11, 0))
    await vi.advanceTimersByTimeAsync(10_000)
    document.dispatchEvent(new Event('visibilitychange'))

    expect(now.value.getTime()).toBe(before)
  })
})
