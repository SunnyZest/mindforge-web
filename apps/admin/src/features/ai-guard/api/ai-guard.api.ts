import type { AiGuardStatusVO, AiGuardToggleDTO } from '@mindforge/shared'

import { http } from '@/api'

/**
 * AI 成本防护。
 *
 * ★ kill-switch 是「发现异常刷量后的止血按钮」：打开后后端所有 AI 调用
 *   直接返回 50302，后台文档认领也会暂停，不需要重启服务。
 * ★ 该接口需要 `admin:ai:manage` 权限。
 */
export const aiGuardApi = {
  /** 预算用量、kill switch、guard Redis 模式 */
  status: () => http.get<AiGuardStatusVO>('/admin/ai/guard/status'),

  /** 打开 / 关闭紧急停用开关；reason 会写入审计日志 */
  toggle: (dto: AiGuardToggleDTO) =>
    http.post<AiGuardStatusVO>('/admin/ai/guard/kill-switch', dto),
}