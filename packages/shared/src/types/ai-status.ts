/**
 * AI 服务状态与高危操作二次确认。
 *
 * 从原 `types.ts` 按业务域拆出；对外仍由 `types/index.ts` 统一导出，
 * 使用方继续 `import type { ... } from '@mindforge/shared'`。
 */

// ---------- 用户端：AI 能力状态 ----------

/**
 * AI 引擎状态。前端据此决定首页徽章的颜色与文案。
 *
 * ⚠️ 后端刻意**不返回模型名** —— 只回答「能不能用」。模型会换、会降级，
 * 把它摊到用户端没有好处。
 */
export type AiEngineStatus =
  /** 服务连得上、模型密钥也配好了 */
  | 'READY'
  /** 服务活着但模型没配全（缺 key）—— AI 功能会全部报「未配置模型」 */
  | 'DEGRADED'
  /** 服务连不上或探测超时 */
  | 'OFFLINE'

export interface AiStatusVO {
  status: AiEngineStatus
  /** AI 模型密钥是否已配置（配合 status 排查用） */
  llmConfigured: boolean
}

/**
 * 单个场景的 AI 配额使用情况。
 *
 * 后端按「用户 + 场景 + 自然日」计数，跨天自动重置。
 * `limit <= 0` 表示该场景不限，此时 `remaining` 为 null。
 */
export interface AiQuotaVO {
  /** 场景标识，如 CHAT / RESUME_OPTIMIZE */
  scene: string
  /** 场景中文名，可直接展示 */
  label: string
  /** 今日已用次数 */
  used: number
  /** 每日上限；<= 0 表示不限 */
  limit: number
  /** 今日剩余次数；不限时为 null */
  remaining: number | null
}

// ---------- 管理端：高危操作二次确认 ----------

/**
 * 二次确认临时凭证。
 *
 * 后端对「删用户 / 批量删用户 / 删角色」这类不可逆操作要求带凭据：
 * 优先 `X-Confirm-Token`（本凭证，Redis 存 5 分钟、用过即核销），
 * 备选 `X-Confirm-Password`（直接带密码）。
 *
 * 前端走前者 —— 密码只在换凭证时发一次，不在每个请求里重复传。
 */
export interface ConfirmTokenVO {
  /** 放进 `X-Confirm-Token` 请求头 */
  confirmToken: string
  /** 有效时长（秒） */
  expiresInSeconds: number
}
