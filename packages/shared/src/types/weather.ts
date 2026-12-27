/**
 * 首页天气关怀卡片（公开接口 GET /app/weather/care）。
 *
 * 后端已经把天气码、单位换算、风向与档位映射成展示口径；
 * 前端只负责排版与图标映射。
 */
export interface WeatherCareVO {
  /** 是否拿到可展示的天气数据；false 时只展示关怀语 */
  available: boolean
  /** 城市名（中文，如：杭州） */
  city: string | null
  /** 预报日期 yyyy-MM-dd（明天） */
  date: string | null
  /** 日期称呼（固定为「明天」） */
  dayLabel: string | null
  /** 天气文字（如：多云 / 小雨） */
  weatherText: string | null
  /** 图标类别：SUNNY / PARTLY_CLOUDY / CLOUDY / OVERCAST / FOG / RAIN / SNOW / SLEET / THUNDER */
  weatherIcon: string | null
  /** 明日最低温 / 最高温（℃，取整） */
  tempMin: number | null
  tempMax: number | null
  /** 体感最低温 / 最高温（℃，取整） */
  apparentMin: number | null
  apparentMax: number | null
  /** 明日空气质量指数（US AQI，取明日逐小时最大值）；上游未返回时为空 */
  aqi: number | null
  /** 明日空气质量档位：优 / 良 / 轻度污染 / 中度污染 / 重度污染 / 严重污染 */
  aqiLevel: string | null
  /** 紫外线指数（明日最大，取整） */
  uvIndex: number | null
  /** 紫外线档位：较弱 / 中等 / 强 / 很强 / 极强 */
  uvLevel: string | null
  /** 风向（16 方位中文，如：东南偏东风） */
  windDirection: string | null
  /** 风力等级（蒲福风级 0~12） */
  windLevel: number | null
  /**
   * 关怀语候选池（后端按当前时段、星期与天气情境挑选）。
   * 旧版后端没有该字段，前端会退回内置兜底句库。
   */
  careLines?: CareLineVO[] | null
  /**
   * 动态指标（后端按天气情境挑 2~4 项，前端只渲染）。
   * 旧版后端没有该字段，前端会退回原来的固定四项口径。
   */
  metrics?: CareMetricVO[] | null
}

/** 一条关怀语（候选池元素），id 用于前端避免连续重复 */
export interface CareLineVO {
  id: string
  title: string
  sub: string
}

/** 卡片右侧的一个动态指标 */
export interface CareMetricVO {
  /** 图标样式键：air / feels / uv / wind / precip / range */
  key: string
  label: string
  value: string
  /** 强调级别：normal / warn */
  tone?: string | null
}
