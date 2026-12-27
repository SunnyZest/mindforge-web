import { onMounted, ref } from 'vue'

import type { WeatherCareVO } from '@mindforge/shared'

const CACHE_KEY = 'mf_care_weather_v1'
const CACHE_TTL_MS = 30 * 60 * 1000
const REQUEST_TIMEOUT_MS = 6_000
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '')

interface CachedWeather {
  at: number
  data: WeatherCareVO
}

function readCache(): WeatherCareVO | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<CachedWeather>
    if (!parsed || typeof parsed.at !== 'number' || !parsed.data) return null
    if (Date.now() - parsed.at > CACHE_TTL_MS) return null
    return parsed.data
  } catch {
    return null
  }
}

function writeCache(data: WeatherCareVO): void {
  try {
    const entry: CachedWeather = { at: Date.now(), data }
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(entry))
  } catch {
    // 隐私模式 / 存储已满：不缓存即可，不影响展示
  }
}

/**
 * 拉取首页天气关怀数据（公开接口，不走带登录态的 http 客户端：
 * 访客没有 token，旧版本后端也可能返回 401，不能触发刷新 / 误清登录态）。
 *
 * 任何失败返回 null；卡片会退化成只显示「今天辛苦了」。
 */
export async function fetchCareWeather(): Promise<WeatherCareVO | null> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    const res = await fetch(`${API_BASE}/app/weather/care`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
    if (!res.ok) return null
    const body = (await res.json()) as { code?: number; data?: WeatherCareVO }
    if (body.code !== 0 || !body.data) return null
    return body.data
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

/**
 * 首页天气关怀：优先用会话缓存（30 分钟），没有则请求一次。
 * 不阻塞首屏：数据到达前 weather 为 null，卡片显示关怀语；到达后自动补上天气。
 */
export function useCareWeather() {
  const weather = ref<WeatherCareVO | null>(null)

  onMounted(async () => {
    const cached = readCache()
    if (cached) {
      weather.value = cached
      return
    }
    const data = await fetchCareWeather()
    if (data) {
      weather.value = data
      // 只缓存可用结果：上游故障时下次进入页面重试一次（后端本身也有缓存兜底）
      if (data.available) {
        writeCache(data)
      }
    }
  })

  return { weather }
}
