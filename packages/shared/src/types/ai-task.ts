/**
 * 用户端：后台 AI 慢任务。
 *
 * 从原 `types.ts` 按业务域拆出；对外仍由 `types/index.ts` 统一导出，
 * 使用方继续 `import type { ... } from '@mindforge/shared'`。
 */

/** 用户全局后台 AI 慢任务展示对象（Java 的 `UserAiTaskVO`） */
export interface UserAiTaskVO {
  id: string
  userId: string | number
  taskKey: string
  taskType: 'resume' | 'match' | 'interview' | 'general' | string
  title: string
  targetRoute?: string | null
  status: 'RUNNING' | 'SUCCESS' | 'FAILED'
  elapsedSeconds: number
  result?: unknown
  resultJson?: string | null
  errorMessage?: string | null
  createdAt: string
  finishedAt?: string | null
}

/** 用户全局后台 AI 慢任务登记请求（Java 的 `UserAiTaskCreateDTO`） */
export interface UserAiTaskCreateDTO {
  id?: string
  taskKey: string
  taskType: string
  title: string
  targetRoute?: string
}

/** 用户全局后台 AI 慢任务状态更新请求（Java 的 `UserAiTaskUpdateDTO`） */
export interface UserAiTaskUpdateDTO {
  status: 'RUNNING' | 'SUCCESS' | 'FAILED'
  elapsedSeconds?: number
  resultJson?: string
  errorMessage?: string
}
