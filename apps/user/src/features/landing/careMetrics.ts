import type { CareMetricVO, WeatherCareVO } from '@mindforge/shared'

/** 卡片右侧一个指标（已归一化，可直接渲染） */
export interface CareMetric {
  key: string
  label: string
  value: string
  tone: 'normal' | 'warn'
}

const MAX_METRICS = 4

function normalizeTone(tone?: string | null): 'normal' | 'warn' {
  return tone === 'warn' ? 'warn' : 'normal'
}

/** 旧版后端 / 未返回 metrics 时的固定四项兜底 */
function legacyMetrics(weather: WeatherCareVO): CareMetric[] {
  const items: CareMetric[] = []
  if (weather.aqiLevel) {
    items.push({ key: 'air', label: '空气质量', value: weather.aqiLevel, tone: 'normal' })
  }
  if (weather.apparentMin !== null && weather.apparentMax !== null) {
    items.push({
      key: 'feels',
      label: '体感',
      value: `${weather.apparentMin}~${weather.apparentMax}°C`,
      tone: 'normal',
    })
  }
  if (weather.uvLevel) {
    items.push({ key: 'uv', label: '紫外线', value: weather.uvLevel, tone: 'normal' })
  }
  if (weather.windDirection && weather.windLevel !== null) {
    items.push({
      key: 'wind',
      label: weather.windDirection,
      value: `${weather.windLevel} 级`,
      tone: 'normal',
    })
  }
  return items
}

function fromServer(metrics: CareMetricVO[]): CareMetric[] {
  return metrics
    .filter((item) => item && item.key && item.label && item.value)
    .slice(0, MAX_METRICS)
    .map((item) => ({
      key: item.key,
      label: item.label,
      value: item.value,
      tone: normalizeTone(item.tone),
    }))
}

/**
 * 指标口径：优先后端按天气情境挑好的 metrics（动态 2~4 项）；
 * 旧版后端没有该字段时退回固定四项，保证前端可以独立发版。
 */
export function resolveCareMetrics(weather: WeatherCareVO): CareMetric[] {
  const serverMetrics = weather.metrics
  if (Array.isArray(serverMetrics) && serverMetrics.length > 0) {
    const resolved = fromServer(serverMetrics)
    if (resolved.length > 0) return resolved
  }
  return legacyMetrics(weather)
}
