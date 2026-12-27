/**
 * 登录会话与设备管理。
 *
 * 从原 `types.ts` 按业务域拆出；对外仍由 `types/index.ts` 统一导出，
 * 使用方继续 `import type { ... } from '@mindforge/shared'`。
 */

/** 登录会话（Java 的 `SessionVO`） */
export interface SessionVO {
  sessionId: string
  deviceName: string
  ip: string
  endType: 'APP' | 'ADMIN' | string
  createdAt: string
  lastActiveAt: string
  current: boolean
}
