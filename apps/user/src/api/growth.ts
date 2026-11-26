import type { GrowthTrendVO } from '@mindforge/shared'

import { http } from './index'

/**
 * 能力成长曲线。
 *
 * 映射后端 `GrowthController`（`/app/growth`）。
 * 数据只读：面试报告得分趋势 + 错题掌握统计，不新增存储。
 */
export const growthApi = {
  /** 最近 N 天的得分趋势，服务端会夹在 7~365 天 */
  trend: (days = 90) => http.get<GrowthTrendVO>('/app/growth/trend', { params: { days } }),
}
