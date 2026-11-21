import type { UserAiTaskCreateDTO, UserAiTaskUpdateDTO, UserAiTaskVO } from '@mindforge/shared'

import { http } from './index'

/**
 * 用户全局后台 AI 慢任务持久化中心。
 *
 * 映射后端 `UserAiTaskController`（`/app/ai-tasks`），
 * 提供跨设备、跨标签页的 AI 慢任务（简历优化、职位匹配、面试出题等）状态追踪与恢复。
 */
export const aiTaskApi = {
  /** 拉取最近慢任务（活跃中 + 最近24小时已完成前10条） */
  getActiveTasks: () => http.get<UserAiTaskVO[]>('/app/ai-tasks/active'),

  /** 创建/登记慢任务 */
  createTask: (dto: UserAiTaskCreateDTO) => http.post<UserAiTaskVO>('/app/ai-tasks', dto),

  /** 更新慢任务状态与结果 */
  updateTask: (id: string, dto: UserAiTaskUpdateDTO) =>
    http.put<UserAiTaskVO>(`/app/ai-tasks/${id}`, dto),

  /** 删除/清空慢任务记录 */
  deleteTask: (id: string) => http.delete<void>(`/app/ai-tasks/${id}`),
}
