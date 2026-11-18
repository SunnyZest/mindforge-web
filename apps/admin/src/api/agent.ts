import type {
  AgentRuntimeStatusVO,
  AgentSkillCreateDTO,
  AgentSkillUpdateDTO,
  AgentSkillVO,
  AgentToolCreateDTO,
  AgentToolTestDTO,
  AgentToolTestResultVO,
  AgentToolType,
  AgentToolUpdateDTO,
  AgentToolVO,
  McpDiscoverDTO,
  McpDiscoverResultVO,
  McpImportDTO,
} from '@mindforge/shared'

import { http } from './index'

/**
 * 管理端 Agent 工具箱 / MCP 导入 / 渐进式领域技能（Skills）接口。
 *
 * ⚠️ 所有带密钥的 `authHeaders` 仅在新增/修改/探测请求时单向提交，
 *    列表接口永远只返回 `hasAuthHeaders` 与脱敏后的 `authHeadersHint`。
 */
export const agentApi = {
  // ---------- 运行态同步快照 ----------
  status: () => http.get<AgentRuntimeStatusVO>('/admin/agent/status'),

  refreshRuntime: () => http.post<AgentRuntimeStatusVO>('/admin/agent/refresh'),

  // ---------- 工具箱 ----------
  listTools: (params?: { toolType?: AgentToolType; status?: number }) =>
    http.get<AgentToolVO[]>('/admin/agent/tools', { params }),

  createTool: (dto: AgentToolCreateDTO) => http.post<AgentToolVO>('/admin/agent/tools', dto),

  updateTool: (id: string, dto: AgentToolUpdateDTO) =>
    http.put<AgentToolVO>(`/admin/agent/tools/${id}`, dto),

  deleteTool: (id: string) => http.delete<void>(`/admin/agent/tools/${id}`),

  /** 在线试运行单个工具 —— 远端 HTTP/MCP 最长可能跑到 60s */
  testTool: (id: string, dto?: AgentToolTestDTO) =>
    http.post<AgentToolTestResultVO>(`/admin/agent/tools/${id}/test`, dto ?? {}, {
      timeout: 70_000,
    }),

  // ---------- MCP Server ----------
  discoverMcp: (dto: McpDiscoverDTO) =>
    http.post<McpDiscoverResultVO>('/admin/agent/mcp/discover', dto, {
      timeout: 70_000,
    }),

  importMcp: (dto: McpImportDTO) => http.post<AgentToolVO[]>('/admin/agent/mcp/import', dto),

  // ---------- 领域技能库（Skills）----------
  listSkills: (params?: { status?: number }) =>
    http.get<AgentSkillVO[]>('/admin/agent/skills', { params }),

  createSkill: (dto: AgentSkillCreateDTO) => http.post<AgentSkillVO>('/admin/agent/skills', dto),

  updateSkill: (id: string, dto: AgentSkillUpdateDTO) =>
    http.put<AgentSkillVO>(`/admin/agent/skills/${id}`, dto),

  deleteSkill: (id: string) => http.delete<void>(`/admin/agent/skills/${id}`),
}
