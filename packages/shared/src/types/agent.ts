/**
 * 管理端：Agent 工具箱 / MCP / Skills。
 *
 * 从原 `types.ts` 按业务域拆出；对外仍由 `types/index.ts` 统一导出，
 * 使用方继续 `import type { ... } from '@mindforge/shared'`。
 */

// ============================================================================
//  管理端 —— Agent 工具箱 / MCP 导入 / 渐进式领域技能（Skills）
//  对着 Java 的 AdminAgentController / AgentToolVO / AgentSkillVO / DTO 核过。
// ============================================================================

/** Agent 工具类型 */
export type AgentToolType = 'BUILTIN' | 'HTTP_API' | 'MCP_HTTP'

/** 自定义 HTTP 工具请求方法 */
export type AgentToolHttpMethod = 'GET' | 'POST' | 'PUT'

/** Agent 工具信息（Java 的 `AgentToolVO` —— 绝不含明文鉴权头） */
export interface AgentToolVO {
  id: string
  code: string
  name: string
  description: string
  toolType: AgentToolType
  parametersSchema: string | null
  httpUrl: string | null
  httpMethod: AgentToolHttpMethod | string | null
  mcpToolName: string | null
  hasAuthHeaders: boolean
  authHeadersHint: string | null
  timeoutSeconds: number
  /** 1 启用 / 0 禁用 */
  status: number
  sortOrder: number
  createdAt: string | null
  updatedAt: string | null
}

/** 管理端新增自定义 HTTP / MCP 工具（Java 的 `AgentToolCreateDTO`） */
export interface AgentToolCreateDTO {
  code: string
  name: string
  description: string
  toolType: 'HTTP_API' | 'MCP_HTTP'
  parametersSchema?: string
  httpUrl: string
  httpMethod?: AgentToolHttpMethod
  mcpToolName?: string
  authHeaders?: Record<string, string>
  timeoutSeconds?: number
  status?: number
  sortOrder?: number
}

/** 管理端修改工具配置或启停状态（Java 的 `AgentToolUpdateDTO`） */
export interface AgentToolUpdateDTO {
  name?: string
  description?: string
  parametersSchema?: string
  httpUrl?: string
  httpMethod?: AgentToolHttpMethod
  mcpToolName?: string
  /** 不传/undefined 保持原加密头不变；传 {} 清空；传非空对象重新加密覆盖 */
  authHeaders?: Record<string, string>
  timeoutSeconds?: number
  status?: number
  sortOrder?: number
}

/** 在线试运行单个工具入参（Java 的 `AgentToolTestDTO`） */
export interface AgentToolTestDTO {
  arguments?: Record<string, unknown>
  knowledgeBaseId?: string
}

/** 在线试运行单个工具结果（Java 的 `AiServiceClient.AgentToolTestData`） */
export interface AgentToolTestResultVO {
  success: boolean
  durationMs: number
  summary: string
  output: string
}

/** 探测外部 MCP Server 入参（Java 的 `McpDiscoverDTO`） */
export interface McpDiscoverDTO {
  serverUrl: string
  authHeaders?: Record<string, string>
  timeoutSeconds?: number
}

/** 探测到的单个远端 MCP 工具 */
export interface McpDiscoveredToolVO {
  name: string
  description: string
  inputSchema: Record<string, unknown> | null
}

/** MCP Server 探测结果 */
export interface McpDiscoverResultVO {
  tools: McpDiscoveredToolVO[]
  total: number
}

/** 批量导入 MCP 工具单项 */
export interface McpImportToolItemDTO {
  remoteName: string
  displayName?: string
  description: string
  parametersSchema?: string
}

/** 批量导入 MCP 工具入参（Java 的 `McpImportDTO`） */
export interface McpImportDTO {
  serverUrl: string
  authHeaders?: Record<string, string>
  codePrefix?: string
  timeoutSeconds?: number
  tools: McpImportToolItemDTO[]
}

/** Agent 领域技能信息（Java 的 `AgentSkillVO`） */
export interface AgentSkillVO {
  id: string
  code: string
  name: string
  description: string
  instructionMarkdown: string
  recommendedTools: string | null
  isBuiltin: boolean
  /** 1 启用 / 0 禁用 */
  status: number
  sortOrder: number
  createdAt: string | null
  updatedAt: string | null
}

/** 管理端新增 Agent 领域技能（Java 的 `AgentSkillCreateDTO`） */
export interface AgentSkillCreateDTO {
  code: string
  name: string
  description: string
  instructionMarkdown: string
  recommendedTools?: string
  status?: number
  sortOrder?: number
}

/** 管理端修改 Agent 领域技能（Java 的 `AgentSkillUpdateDTO`） */
export interface AgentSkillUpdateDTO {
  name?: string
  description?: string
  instructionMarkdown?: string
  recommendedTools?: string
  status?: number
  sortOrder?: number
}

/** AI 引擎内存当前生效的 Agent 运行态快照（Java 的 `AiServiceClient.AgentRuntimeStatusData`） */
export interface AgentRuntimeStatusVO {
  toolCount: number
  skillCount: number
  /** java = 来自管理端数据库配置；fallback = 回退 Python 内置默认 */
  source: 'java' | 'fallback' | string
  /** 上一次成功同步的时间（ISO 带时区），从未成功过为 null */
  refreshedAt: string | null
  /** 上一次拉取失败的错误信息，正常时为 null */
  lastError: string | null
}
