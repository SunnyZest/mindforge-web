/**
 * 管理端：性能耗时与高危操作告警。
 *
 * 从原 `types.ts` 按业务域拆出；对外仍由 `types/index.ts` 统一导出，
 * 使用方继续 `import type { ... } from '@mindforge/shared'`。
 */

// ---------- 管理端：性能耗时（Java 的 AdminMetricsController）----------

/** AI 调用 / AI 首 token 延迟 / 异步任务 / 任务排队 / 关键 HTTP 接口 / MyBatis 语句 */
export type PerfMetricType =
  | 'AI_CALL'
  | 'AI_TTFT'
  | 'ASYNC_TASK'
  | 'ASYNC_QUEUE'
  | 'HTTP_API'
  | 'SQL'

/** 性能耗时查询 —— 三个接口共用，日期可空（默认最近 7 天，最多 90 天） */
export interface PerfMetricsQuery {
  /** ISO 日期 yyyy-MM-dd */
  from?: string
  to?: string
}

/** 某类指标的区间概览（Java 的 `PerfTypeSummaryVO`） */
export interface PerfTypeSummaryVO {
  type: PerfMetricType
  requests: number
  successCount: number
  failedCount: number
  /** 0~1 的小数 */
  successRate: number
  avgDurationMs: number
  p50Ms: number
  p95Ms: number
  maxMs: number
}

/** 按场景 / 任务类型 / 接口拆分（Java 的 `PerfBreakdownVO`） */
export interface PerfBreakdownVO {
  name: string
  requests: number
  failedCount: number
  successRate: number
  avgDurationMs: number
  p50Ms: number
  p95Ms: number
  maxMs: number
}

/** 按小时或按天的趋势（Java 的 `PerfTrendVO`） */
export interface PerfTrendVO {
  /** yyyy-MM-dd 或 yyyy-MM-dd HH:00 */
  time: string
  requests: number
  failedCount: number
  avgDurationMs: number
  p95Ms: number
}

// ---------- 管理端：高危操作告警（Java 的 AlertVO / AdminAlertController）----------
export interface AdminAlertVO {
  id: string
  /** 触发操作的用户 id；系统触发时为 null */
  userId: string | null
  /** 高危操作，如 ROLE_ASSIGN_PERMISSION */
  action: string
  /** 资源类型 */
  resourceType: string | null
  /** 资源 id */
  resourceId: string | null
  /** 触发请求的 traceId，可跳审计日志对照 */
  requestId: string | null
  /** 告警标题，如「高危操作告警：ROLE_CREATE（成功）」 */
  title: string
  /** 操作明细 JSON 字符串，前端自行解析 */
  detailJson: string | null
  /** 是否已读 */
  read: boolean
  /** 标记已读的管理员 id */
  readBy: string | null
  /** 标记已读时间 */
  readAt: string | null
  /** 发生时间 */
  createdAt: string
}

export interface AdminAlertQuery {
  page?: number
  pageSize?: number
  /** 是否只看未读 */
  unreadOnly?: boolean
  /** 排序字段白名单：action | resourceType | createdAt */
  sortBy?: 'action' | 'resourceType' | 'createdAt'
  /** 排序方向：asc | desc */
  sortOrder?: 'asc' | 'desc'
}
