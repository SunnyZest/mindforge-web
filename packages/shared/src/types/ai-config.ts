/**
 * 管理端：AI 模型、成本防护、审计与仪表盘。
 *
 * 从原 `types.ts` 按业务域拆出；对外仍由 `types/index.ts` 统一导出，
 * 使用方继续 `import type { ... } from '@mindforge/shared'`。
 */

import type { PageQuery } from './common'

/** 模型用途 */
export type AiScene = 'CHAT' | 'EMBEDDING' | 'RERANK'

/** AI 模型配置（Java 的 `AiModelVO`）—— ⚠️ 永远不含明文 apiKey */
export interface AiModelVO {
  id: string
  name: string
  scene: AiScene
  provider: string
  modelName: string
  baseUrl: string | null
  /** 尾部提示，如 `****abcd`；未配置时为 null */
  apiKeyHint: string | null
  hasApiKey: boolean
  temperature: number | null
  maxTokens: number | null
  timeoutSeconds: number | null
  /** 是否该用途下的默认配置 */
  isDefault: boolean
  /** 1 启用 / 0 禁用 */
  status: number
  description: string | null
  createdAt: string | null
  updatedAt: string | null
}

export interface AiModelCreateDTO {
  name: string
  scene: AiScene
  provider: string
  modelName: string
  baseUrl?: string
  /** 明文只在本次请求里出现，后端落库前加密 */
  apiKey?: string
  /** 0 ~ 2 */
  temperature?: number
  maxTokens?: number
  timeoutSeconds?: number
  isDefault?: boolean
  /** 不传默认 1 */
  status?: number
  description?: string
}

export interface AiModelUpdateDTO {
  name?: string
  scene?: AiScene
  provider?: string
  modelName?: string
  baseUrl?: string
  /** ⚠️ 传 null = 保持原有 Key 不变（不是清空） */
  apiKey?: string
  temperature?: number
  maxTokens?: number
  timeoutSeconds?: number
  isDefault?: boolean
  status?: number
  description?: string
}

/**
 * 单个用途的**当前生效**配置（Java 的 `AiEffectiveConfigVO.SceneVO`）。
 *
 * ⚠️ 这不是 `AiModelVO` 的投影 —— 它是 Python 内存缓存里真正在用的那份。
 * 两者经常不一致，而「不一致」正是这个接口要暴露的东西：
 * 某用途多条却没勾默认时生效的是 id 最大的那条；一条都没配时走 .env，
 * 库里根本没有这条记录。只看列表永远答不出「现在到底在用什么」。
 */
export interface AiEffectiveSceneVO {
  /** 用途：CHAT / EMBEDDING / RERANK */
  scene: AiScene
  /** 生效的模型名；空串表示未配置（RERANK 没有 .env 兜底） */
  model: string
  /** java = 来自管理端配置；env = 回退环境变量 */
  source: string
  baseUrl: string
  /** ⚠️ 永远不返回 Key 本身，只有「配没配」 */
  hasKey: boolean
}

/** AI 配置当前生效情况（Java 的 `AiEffectiveConfigVO`，转发 Python 内存快照） */
export interface AiEffectiveConfigVO {
  /** 每个用途一条，没配置的也会出现（source = 'env'） */
  scenes: AiEffectiveSceneVO[]
  /** 上一次成功同步配置的时间（ISO 带时区）；null = 从没成功同步过 */
  refreshedAt: string | null
  /** 上一次同步失败的原因；成功时为 null */
  lastError: string | null
}

/* ============================================================
   管理端 · AI 成本防护
   ============================================================ */

/** AI 成本防护状态（Java 的 `AiGuardStatusVO`） */
export interface AiGuardStatusVO {
  /** 防护总开关（配置项）；false 时只保留 kill switch 生效 */
  enabled: boolean
  /** 紧急停用开关是否打开 */
  killSwitch: boolean
  /** 停用原因（可空） */
  killSwitchReason: string | null
  /** 全局今日已消耗 token */
  globalTokensUsed: number
  /** 全局每日 token 预算；<= 0 表示不限 */
  globalTokenBudget: number
  /** 全局今日已调用次数 */
  globalCallsUsed: number
  /** 全局每日调用预算；<= 0 表示不限 */
  globalCallBudget: number
  /** 单用户每日 token 预算；<= 0 表示不限 */
  perUserTokenBudget: number
  /** DEDICATED = 独立 guard Redis；MAIN_FALLBACK = 回退主 Redis */
  guardRedisMode: 'DEDICATED' | 'MAIN_FALLBACK' | string
  /** 统计日期 yyyy-MM-dd */
  day: string
}

/** 管理端切换 AI 紧急停用开关 */
export interface AiGuardToggleDTO {
  /** true = 暂停所有 AI 调用；false = 恢复 */
  enabled: boolean
  /** 操作原因，写审计日志 */
  reason?: string
}

/* ============================================================
   管理端 · 审计日志 / 仪表盘
   ============================================================ */

/** 审计日志（Java 的 `AuditLogVO`） */
export interface AuditLogVO {
  id: string
  /** 操作人；未登录（如登录失败）时为 null */
  userId: string | null
  /** 动作，如 ADMIN_LOGIN */
  action: string
  resourceType: string | null
  resourceId: string | null
  /** 链路 id，可与后端日志文件关联 */
  requestId: string | null
  httpMethod: string | null
  requestUri: string | null
  ip: string | null
  userAgent: string | null
  /** SUCCESS / FAIL */
  result: string
  /** 明细，JSON 字符串 —— 前端自行解析 */
  detailJson: string | null
  createdAt: string | null
}

export interface AuditLogQuery extends PageQuery {
  userId?: string | number
  action?: string
  resourceType?: string
  result?: string
  /** ISO 时间字符串 */
  from?: string
  to?: string
}

/** 仪表盘统计（Java 的 `DashboardVO`）—— 各项都不含已删除数据 */
export interface DashboardVO {
  userCount: number
  knowledgeBaseCount: number
  documentCount: number
  aiRequestCount: number
  tokenUsage: number
}
