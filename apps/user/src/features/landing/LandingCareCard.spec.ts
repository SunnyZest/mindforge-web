import { nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'

import type { CareLineVO, WeatherCareVO } from '@mindforge/shared'

import LandingCareCard from './LandingCareCard.vue'
import { FALLBACK_CARE_LINES } from './careLine'

const DEFAULT_LINE: CareLineVO = { id: 't1', title: '今天辛苦了', sub: '路虽长远，行则将至。' }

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
    careLines: [DEFAULT_LINE],
    ...overrides,
  }
}

function mountCard(weather: WeatherCareVO | null = makeWeather()) {
  return mount(LandingCareCard, { props: { weather } })
}

describe('LandingCareCard（首页天气关怀卡片）', () => {
  it('没有天气数据：降级为只有关怀语的窄卡片，使用内置兜底句库且可换一句', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const wrapper = mountCard(null)

    expect(wrapper.classes()).toContain('care--quote')
    expect(wrapper.find('.care__metrics').exists()).toBe(false)
    expect(wrapper.find('.care__temp').exists()).toBe(false)
    expect(wrapper.find('.care__warm-title').text()).toBe(FALLBACK_CARE_LINES[0].title)
    expect(wrapper.find('.care__warm-sub').text()).toBe(FALLBACK_CARE_LINES[0].sub)
    expect(wrapper.find('.care__swap').exists()).toBe(true)
  })

  it('available=false 或缺少城市：同样只展示关怀语，不猜城市', () => {
    const unavailable = mountCard(makeWeather({ available: false }))
    expect(unavailable.classes()).toContain('care--quote')
    expect(unavailable.text()).not.toContain('杭州')

    const noCity = mountCard(makeWeather({ city: null }))
    expect(noCity.classes()).toContain('care--quote')
    expect(noCity.find('.care__metrics').exists()).toBe(false)
  })

  it('完整天气（旧版后端无 metrics / 单条关怀语）：固定四项指标兜底、不渲染换句按钮', () => {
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
    expect(wrapper.find('.care__swap').exists()).toBe(false)
  })

  it('后端动态指标：按返回顺序渲染并给 warn 项加强调样式，不再固定四项', () => {
    const wrapper = mountCard(
      makeWeather({
        metrics: [
          { key: 'precip', label: '降水', value: '记得带伞', tone: 'warn' },
          { key: 'feels', label: '体感', value: '0~7°C', tone: 'normal' },
        ],
      }),
    )

    const items = wrapper.findAll('.care__metric')
    expect(items).toHaveLength(2)
    expect(items[0].classes()).toContain('care__metric--warn')
    expect(items[0].find('.care__metric-label').text()).toBe('降水')
    expect(items[0].find('.care__metric-value').text()).toBe('记得带伞')
    expect(items[0].find('.metric-icon').classes()).toContain('metric-icon--precip')
    expect(items[1].classes()).not.toContain('care__metric--warn')
    expect(items[1].find('.care__metric-label').text()).toBe('体感')
  })

  it('动态指标的全部图标 key 都能渲染，未知 key 也有兜底图标', () => {
    const keys = ['air', 'feels', 'uv', 'wind', 'precip', 'range', 'unknown']
    for (const key of keys) {
      const wrapper = mountCard(
        makeWeather({ metrics: [{ key, label: '某项', value: '值', tone: 'normal' }] }),
      )
      const icon = wrapper.find('.metric-icon')
      expect(icon.exists()).toBe(true)
      expect(icon.classes()).toContain(`metric-icon--${key}`)
      expect(icon.find('svg').exists()).toBe(true)
    }
  })

  it('旧版后端缺少空气质量 / 风力数据时对应指标不渲染，不出现空白或 null', () => {
    const wrapper = mountCard(makeWeather({ aqiLevel: null, windDirection: null }))

    const labels = wrapper.findAll('.care__metric-label').map((m) => m.text())
    expect(labels).toEqual(['体感', '紫外线'])
    expect(wrapper.text()).not.toContain('null')
  })

  it('温度或日期称呼缺失时优雅兜底，不出现 null', () => {
    const wrapper = mountCard(makeWeather({ tempMin: null, tempMax: null, dayLabel: null }))

    expect(wrapper.find('.care__temp').text().replace(/\s+/g, '')).toBe('°C')
    expect(wrapper.find('.care__where').text().replace(/\s+/g, ' ')).toBe('明天 · 杭州')
    expect(wrapper.text()).not.toContain('null')
  })

  it('多条候选：首次随机挑一句、点击按钮换一句、再次挂载避开刚说过的', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const pool: CareLineVO[] = [
      { id: 'a', title: '句A', sub: '副句A。' },
      { id: 'b', title: '句B', sub: '副句B。' },
      { id: 'c', title: '句C', sub: '副句C。' },
    ]
    const first = mountCard(makeWeather({ careLines: pool }))
    expect(first.find('.care__warm-title').text()).toBe('句A')
    expect(first.find('.care__swap').exists()).toBe(true)

    await first.find('.care__swap').trigger('click')
    await nextTick()
    expect(first.find('.care__warm-title').text()).toBe('句B')
    expect(first.find('.care__warm-sub').text()).toBe('副句B。')
    first.unmount()

    const second = mountCard(makeWeather({ careLines: pool }))
    expect(second.find('.care__warm-title').text()).toBe('句C')
    second.unmount()
  })

  it('天气数据晚到：先展示兜底句，候选池到达后自动切换到池子里的句子', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const wrapper = mountCard(null)
    expect(wrapper.find('.care__warm-title').text()).toBe(FALLBACK_CARE_LINES[0].title)

    await wrapper.setProps({
      weather: makeWeather({ careLines: [{ id: 'live', title: '雨停了', sub: '出门走走吧。' }] }),
    })
    await nextTick()

    expect(wrapper.find('.care__warm-title').text()).toBe('雨停了')
    expect(wrapper.find('.care__warm-sub').text()).toBe('出门走走吧。')
  })

  it('旧版后端没有 careLines 字段：退回内置句库并保留换句按钮', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const wrapper = mountCard(makeWeather({ careLines: null }))

    expect(wrapper.find('.care__warm-title').text()).toBe(FALLBACK_CARE_LINES[0].title)
    expect(wrapper.find('.care__swap').exists()).toBe(true)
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
