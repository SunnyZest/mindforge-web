import { describe, expect, it } from 'vitest'

import type { CareMetricVO, WeatherCareVO } from '@mindforge/shared'

import { resolveCareMetrics } from './careMetrics'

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

describe('resolveCareMetrics（指标口径）', () => {
  it('优先使用后端动态指标：保留顺序、归一化 tone、截断到 4 项并过滤无效项', () => {
    const serverMetrics: CareMetricVO[] = [
      { key: 'precip', label: '降水', value: '记得带伞', tone: 'warn' },
      { key: 'air', label: '空气质量', value: '优', tone: 'STRANGE' },
      { key: 'feels', label: '体感', value: '0~7°C', tone: null },
      { key: 'bad', label: '', value: '空标签' },
      { key: 'uv', label: '紫外线', value: '中等', tone: 'warn' },
      { key: 'wind', label: '东风', value: '4 级', tone: 'normal' },
    ]

    const metrics = resolveCareMetrics(makeWeather({ metrics: serverMetrics }))

    expect(metrics).toEqual([
      { key: 'precip', label: '降水', value: '记得带伞', tone: 'warn' },
      { key: 'air', label: '空气质量', value: '优', tone: 'normal' },
      { key: 'feels', label: '体感', value: '0~7°C', tone: 'normal' },
      { key: 'uv', label: '紫外线', value: '中等', tone: 'warn' },
    ])
  })

  it('后端 metrics 为空数组或全是无效项时退回固定四项', () => {
    for (const metrics of [[], [{ key: '', label: 'x', value: 'y' }] as CareMetricVO[]]) {
      const resolved = resolveCareMetrics(makeWeather({ metrics }))
      expect(resolved.map((item) => item.key)).toEqual(['air', 'feels', 'uv', 'wind'])
      expect(resolved.every((item) => item.tone === 'normal')).toBe(true)
    }
  })

  it('旧版后端没有 metrics 字段：按固定口径只列有数据的项', () => {
    const full = resolveCareMetrics(makeWeather())
    expect(full).toEqual([
      { key: 'air', label: '空气质量', value: '优', tone: 'normal' },
      { key: 'feels', label: '体感', value: '0~7°C', tone: 'normal' },
      { key: 'uv', label: '紫外线', value: '较弱', tone: 'normal' },
      { key: 'wind', label: '东南偏东风', value: '2 级', tone: 'normal' },
    ])

    const sparse = resolveCareMetrics(
      makeWeather({
        aqiLevel: null,
        apparentMin: null,
        uvLevel: null,
        windDirection: null,
        windLevel: null,
      }),
    )
    expect(sparse).toEqual([])
  })
})
