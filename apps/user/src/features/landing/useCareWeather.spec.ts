import { defineComponent, h } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { WeatherCareVO } from '@mindforge/shared'

import { fetchCareWeather, useCareWeather } from './useCareWeather'

const CACHE_KEY = 'mf_care_weather_v1'

function makeWeather(overrides: Partial<WeatherCareVO> = {}): WeatherCareVO {
  return {
    available: true,
    city: '杭州',
    date: '2026-12-28',
    dayLabel: '明天',
    weatherText: '小雨',
    weatherIcon: 'RAIN',
    tempMin: 2,
    tempMax: 9,
    apparentMin: 0,
    apparentMax: 7,
    aqi: 42,
    aqiLevel: '优',
    uvIndex: 2,
    uvLevel: '较弱',
    windDirection: '东南偏东风',
    windLevel: 2,
    ...overrides,
  }
}

function jsonResponse(body: unknown, ok = true) {
  return { ok, json: async () => body }
}

function mountCare() {
  let api!: ReturnType<typeof useCareWeather>
  const wrapper = mount(
    defineComponent({
      setup() {
        api = useCareWeather()
        return () => h('div')
      },
    }),
  )
  return { api, wrapper }
}

describe('useCareWeather（首页天气关怀数据）', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('没有缓存时请求公开接口，成功后写入天气与会话缓存', async () => {
    const weather = makeWeather()
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ code: 0, data: weather }))
    vi.stubGlobal('fetch', fetchMock)
    const { api } = mountCare()
    await flushPromises()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/api/app/weather/care')
    expect((init.headers as Record<string, string>).Accept).toBe('application/json')
    expect(init.signal).toBeDefined()

    expect(api.weather.value).toEqual(weather)
    const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || '{}')
    expect(cached.data).toEqual(weather)
    expect(typeof cached.at).toBe('number')
  })

  it('命中 30 分钟内缓存：不发请求直接用缓存', async () => {
    const weather = makeWeather()
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data: weather }))
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const { api } = mountCare()
    // 缓存命中时 setup 阶段就可用，首屏不会先闪兜底句
    expect(api.weather.value).toEqual(weather)
    await flushPromises()

    expect(fetchMock).not.toHaveBeenCalled()
    expect(api.weather.value).toEqual(weather)
  })

  it('缓存过期或损坏：忽略缓存重新请求', async () => {
    const fresh = makeWeather({ city: '上海' })
    sessionStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ at: Date.now() - 31 * 60 * 1000, data: makeWeather() }),
    )
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ code: 0, data: fresh }))
    vi.stubGlobal('fetch', fetchMock)
    mountCare()
    await flushPromises()
    expect(fetchMock).toHaveBeenCalledTimes(1)

    fetchMock.mockClear()
    sessionStorage.setItem(CACHE_KEY, '{not json')
    mountCare()
    await flushPromises()
    expect(fetchMock).toHaveBeenCalledTimes(1)

    fetchMock.mockClear()
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data: null }))
    mountCare()
    await flushPromises()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('接口失败 / 返回码非 0 / 无 data：weather 保持 null，不写缓存', async () => {
    const cases = [
      vi.fn().mockResolvedValue(jsonResponse({ code: 0, data: makeWeather() }, false)),
      vi.fn().mockResolvedValue(jsonResponse({ code: 50001, message: 'err' })),
      vi.fn().mockResolvedValue(jsonResponse({ code: 0 })),
      vi.fn().mockRejectedValue(new Error('network down')),
    ]
    for (const fetchMock of cases) {
      vi.stubGlobal('fetch', fetchMock)
      const { api } = mountCare()
      await flushPromises()
      expect(api.weather.value).toBeNull()
      expect(sessionStorage.getItem(CACHE_KEY)).toBeNull()
      vi.unstubAllGlobals()
    }
  })

  it('后端返回 available=false：把降级结果交给卡片（只显示关怀语），但不缓存', async () => {
    const unavailable = makeWeather({ available: false, city: null, tempMin: null, tempMax: null })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ code: 0, data: unavailable })))
    const { api } = mountCare()
    await flushPromises()

    expect(api.weather.value?.available).toBe(false)
    expect(sessionStorage.getItem(CACHE_KEY)).toBeNull()
  })

  it('请求超时：中止请求并静默降级', async () => {
    vi.useFakeTimers()
    vi.stubGlobal(
      'fetch',
      vi.fn((_url: string, init?: RequestInit) => {
        return new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('aborted')))
        })
      }),
    )
    const { api } = mountCare()
    await vi.advanceTimersByTimeAsync(6000)
    await flushPromises()

    expect(api.weather.value).toBeNull()
  })

  it('fetchCareWeather 直接调用时返回结构与错误兜底', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ code: 0, data: makeWeather() })))
    await expect(fetchCareWeather()).resolves.toEqual(makeWeather())

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    await expect(fetchCareWeather()).resolves.toBeNull()
  })
})
