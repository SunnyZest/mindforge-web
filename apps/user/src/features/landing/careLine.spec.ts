import { defineComponent, h, nextTick, ref, type MaybeRefOrGetter } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'

import type { CareLineVO } from '@mindforge/shared'

import { FALLBACK_CARE_LINES, pickCareLine, useCareLine } from './careLine'

const RECENT_KEY = 'mf_care_line_recent_v1'

function makeLines(count: number): CareLineVO[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `l${index + 1}`,
    title: `标题${index + 1}`,
    sub: `副句${index + 1}。`,
  }))
}

function readRecent(): string[] {
  return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]') as string[]
}

type Pool = CareLineVO[] | null | undefined

function mountLine(pool: MaybeRefOrGetter<Pool>) {
  let api!: ReturnType<typeof useCareLine>
  const wrapper = mount(
    defineComponent({
      setup() {
        api = useCareLine(pool)
        return () => h('span', api.line.value.id)
      },
    }),
  )
  return { api, wrapper }
}

describe('pickCareLine（关怀语挑选纯函数）', () => {
  it('按 random 定位候选，越界值收敛到合法范围', () => {
    const pool = makeLines(3)

    expect(pickCareLine(pool, [], () => 0).id).toBe('l1')
    expect(pickCareLine(pool, [], () => 0.9999).id).toBe('l3')
    expect(pickCareLine(pool, [], () => 1).id).toBe('l3')
    expect(pickCareLine(pool, [], () => -1).id).toBe('l1')
    expect(pickCareLine(pool, [], () => Number.NaN).id).toBe('l1')
  })

  it('优先避开最近说过的句子；全部避不开时退回整池', () => {
    const pool = makeLines(2)

    expect(pickCareLine(pool, ['l1'], () => 0).id).toBe('l2')
    expect(pickCareLine(pool, ['l1', 'l2'], () => 0).id).toBe('l1')
  })

  it('候选池为空时退回内置兜底句库', () => {
    const picked = pickCareLine([], [], () => 0)

    expect(picked).toEqual(FALLBACK_CARE_LINES[0])
    expect(FALLBACK_CARE_LINES.length).toBeGreaterThanOrEqual(6)
  })
})

describe('useCareLine（组件内轮换）', () => {
  it('每次挂载随机挑一句，并记住最近 3 条避免连续重复', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const pool = makeLines(3)

    const first = mountLine(pool)
    expect(first.api.line.value.id).toBe('l1')
    expect(readRecent()).toEqual(['l1'])
    first.wrapper.unmount()

    const second = mountLine(pool)
    expect(second.api.line.value.id).toBe('l2')
    expect(readRecent()).toEqual(['l2', 'l1'])
    second.wrapper.unmount()

    const third = mountLine(pool)
    expect(third.api.line.value.id).toBe('l3')
    expect(readRecent()).toEqual(['l3', 'l2', 'l1'])
    third.wrapper.unmount()
  })

  it('全部句子最近都说过时回到整池，并把当前句移到记录最前', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    localStorage.setItem(RECENT_KEY, JSON.stringify(['l3', 'l2', 'l1']))

    const { api, wrapper } = mountLine(makeLines(3))

    expect(api.line.value.id).toBe('l1')
    expect(readRecent()).toEqual(['l1', 'l3', 'l2'])
    wrapper.unmount()
  })

  it('next() 立即换一条，连续点击每次都不同', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const pool = makeLines(3)
    const { api, wrapper } = mountLine(pool)
    expect(api.line.value.id).toBe('l1')

    api.next()
    expect(api.line.value.id).toBe('l2')

    api.next()
    expect(api.line.value.id).toBe('l3')
    expect(readRecent()).toEqual(['l3', 'l2', 'l1'])
    wrapper.unmount()
  })

  it('候选池从兜底变为真实数据时自动换到池子里的句子', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const pool = ref<Pool>(null)
    const { api, wrapper } = mountLine(() => pool.value)
    expect(api.line.value.id).toBe(FALLBACK_CARE_LINES[0].id)

    pool.value = makeLines(2)
    await nextTick()

    expect(api.line.value.id).toBe('l1')
    expect(api.hasChoices.value).toBe(true)
    expect(readRecent()).toEqual(['l1'])
    wrapper.unmount()
  })

  it('只有一条候选时 hasChoices 为 false', () => {
    const { api, wrapper } = mountLine(makeLines(1))

    expect(api.line.value.id).toBe('l1')
    expect(api.hasChoices.value).toBe(false)
    wrapper.unmount()
  })

  it('localStorage 里是坏数据 / 非数组时忽略', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)

    localStorage.setItem(RECENT_KEY, '{bad json')
    const broken = mountLine(makeLines(2))
    expect(broken.api.line.value.id).toBe('l1')
    broken.wrapper.unmount()

    localStorage.setItem(RECENT_KEY, JSON.stringify({ nope: true }))
    const notArray = mountLine(makeLines(2))
    expect(notArray.api.line.value.id).toBe('l1')
    notArray.wrapper.unmount()
  })

  it('localStorage 读写抛错时静默降级，不影响展示', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })

    const { api, wrapper } = mountLine(makeLines(2))

    expect(api.line.value.id).toBe('l1')
    api.next()
    expect(api.line.value.id).toBe('l2')
    wrapper.unmount()
  })
})
