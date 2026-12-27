import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import type { WeatherCareVO } from '@mindforge/shared'

import LandingCareCard from './LandingCareCard.vue'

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

function mountCard(weather: WeatherCareVO | null = makeWeather()) {
  return mount(LandingCareCard, { props: { weather } })
}

describe('LandingCareCard（首页天气关怀卡片）', () => {
  it('没有天气数据：降级为只有关怀语的窄卡片，不出现任何天气信息', () => {
    const wrapper = mountCard(null)

    expect(wrapper.classes()).toContain('care--quote')
    expect(wrapper.find('.care__metrics').exists()).toBe(false)
    expect(wrapper.find('.care__temp').exists()).toBe(false)
    expect(wrapper.text()).toContain('今天辛苦了')
    expect(wrapper.text()).toContain('路虽长远，行则将至。')
  })

  it('available=false 或缺少城市：同样只展示关怀语，不猜城市', () => {
    const unavailable = mountCard(makeWeather({ available: false }))
    expect(unavailable.classes()).toContain('care--quote')
    expect(unavailable.text()).not.toContain('杭州')

    const noCity = mountCard(makeWeather({ city: null }))
    expect(noCity.classes()).toContain('care--quote')
    expect(noCity.find('.care__metrics').exists()).toBe(false)
  })

  it('完整天气：地点 / 温度范围 / 天气文字 + 四项指标 + 关怀语', () => {
    const wrapper = mountCard()

    expect(wrapper.classes()).toContain('care--full')
    expect(wrapper.find('.care__where').text().replace(/\s+/g, ' ')).toBe('明天 · 杭州')
    expect(wrapper.find('.care__temp').text().replace(/\s+/g, '')).toBe('2~9°C')
    expect(wrapper.find('.care__cond').text()).toBe('小雨')
    expect(wrapper.find('.care__glyph svg').exists()).toBe(true)

    const metrics = wrapper.findAll('.care__metric').map((m) => ({
      label: m.find('.care__metric-label').text(),
      value: m.find('.care__metric-value').text(),
      icon: m.find('.metric-icon').classes().find((c) => c.startsWith('metric-icon--')),
    }))
    expect(metrics).toEqual([
      { label: '空气质量', value: '优', icon: 'metric-icon--air' },
      { label: '体感', value: '0~7°C', icon: 'metric-icon--feels' },
      { label: '紫外线', value: '较弱', icon: 'metric-icon--uv' },
      { label: '东南偏东风', value: '2 级', icon: 'metric-icon--wind' },
    ])
    expect(wrapper.text()).toContain('今天辛苦了')
    expect(wrapper.text()).toContain('路虽长远，行则将至。')
  })

  it('缺少空气质量 / 风力数据时对应指标不渲染，不出现空白或 null', () => {
    const wrapper = mountCard(makeWeather({ aqiLevel: null, windDirection: null }))

    const labels = wrapper.findAll('.care__metric-label').map((m) => m.text())
    expect(labels).toEqual(['体感', '紫外线'])
    expect(wrapper.text()).not.toContain('null')
  })

  it('天气图标按 weatherIcon 切换，未知值走多云兜底', () => {
    const icons = [
      'SUNNY',
      'PARTLY_CLOUDY',
      'CLOUDY',
      'OVERCAST',
      'FOG',
      'RAIN',
      'SNOW',
      'SLEET',
      'THUNDER',
      'UNKNOWN',
    ]
    for (const weatherIcon of icons) {
      const wrapper = mountCard(makeWeather({ weatherIcon }))
      expect(wrapper.find('.glyph').exists()).toBe(true)
      expect(wrapper.find('.care__glyph').exists()).toBe(true)
    }
    // 缺省 icon 也用多云
    const noIcon = mountCard(makeWeather({ weatherIcon: null }))
    expect(noIcon.find('.glyph').exists()).toBe(true)
  })
})
