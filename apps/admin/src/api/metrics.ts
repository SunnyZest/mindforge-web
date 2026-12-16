import type {
  PerfBreakdownVO,
  PerfMetricType,
  PerfMetricsQuery,
  PerfTrendVO,
  PerfTypeSummaryVO,
} from '@mindforge/shared'

import { http } from './index'

/**
 * 性能耗时统计。
 *
 * 数据来自 Java 侧埋点按分钟聚合的 perf_metric_bucket；
 * 日期不传 = 后端默认最近 7 天，最多查 90 天。
 */
export const metricsApi = {
  /** 三类指标概览（AI_CALL / ASYNC_TASK / HTTP_API 各一条） */
  summary: (query: PerfMetricsQuery = {}) =>
    http.get<PerfTypeSummaryVO[]>('/admin/metrics/summary', { params: query }),

  /** 按场景 / 任务类型 / 接口拆分 */
  breakdown: (type: PerfMetricType, query: PerfMetricsQuery = {}) =>
    http.get<PerfBreakdownVO[]>('/admin/metrics/breakdown', { params: { type, ...query } }),

  /** 按小时或按天的趋势 —— 后端根据范围自动决定粒度 */
  trend: (type: PerfMetricType, query: PerfMetricsQuery = {}) =>
    http.get<PerfTrendVO[]>('/admin/metrics/trend', { params: { type, ...query } }),
}