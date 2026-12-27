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
  /** 当前空气质量指数（US AQI） */
  aqi: number | null
  /** 空气质量档位：优 / 良 / 轻度污染 / 中度污染 / 重度污染 / 严重污染 */
  aqiLevel: string | null
  /** 紫外线指数（明日最大，取整） */
  uvIndex: number | null
  /** 紫外线档位：较弱 / 中等 / 强 / 很强 / 极强 */
  uvLevel: string | null
  /** 风向（16 方位中文，如：东南偏东风） */
  windDirection: string | null
  /** 风力等级（蒲福风级 0~12） */
  windLevel: number | null
}
