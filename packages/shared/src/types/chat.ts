/**
 * 用户端：对话问答（RAG / SSE）。
 *
 * 从原 `types.ts` 按业务域拆出；对外仍由 `types/index.ts` 统一导出，
 * 使用方继续 `import type { ... } from '@mindforge/shared'`。
 */

// ============================================================================
//  用户端 —— 对话问答（RAG）
// ============================================================================

/** 引用来源（Java 的 `SourceVO`）—— 正文里标注的就是它 */
export interface SourceVO {
  documentId: string
  documentName: string | null
  /** ★ 点它去 GET /app/chunks/{chunkId} 拿原文片段 —— 这是「引用溯源」的关键 */
  chunkId: string
  pageNo: number | null
  /** 相关度得分 */
  score: number | null
}

/** 会话（Java 的 `ConversationVO`） */
export interface ConversationVO {
  conversationId: string
  knowledgeBaseId: string | null
  title: string
  modelName: string | null
  messageCount: number | null
  createdAt: string | null
  updatedAt: string | null
}

/** 消息（Java 的 `MessageVO`） */
export interface MessageVO {
  messageId: string
  /** USER / ASSISTANT */
  role: string
  content: string
  modelName: string | null
  /**
   * ★ 助手消息带的引用来源。
   *
   * ⚠️ **可能是 null** —— 实测确认：用户消息的 sources 就是 null。
   *    原因在后端：`ConversationServiceImpl` 只在来源非空时才 set，
   *    其它服务（简历/职位/面试）都有 `nullToEmpty` 兜底，只有它没有。
   *    所以这里必须按可空处理 —— 直接 `.length` 会让「打开带历史的会话」整页白屏。
   */
  sources: SourceVO[] | null
  /** Agent 模式助手消息的持久化工具调度轨迹（非 Agent 模式或老数据为 null/undefined） */
  toolTrace?: ChatToolTraceItem[] | null
  createdAt: string | null
}

/** 会话详情（Java 的 `ConversationDetailVO`） */
export interface ConversationDetailVO extends ConversationVO {
  messages: MessageVO[]
}

/** 创建会话（Java 的 `CreateConversationDTO`）—— 两个字段都必填 */
export interface CreateConversationDTO {
  knowledgeBaseId?: string | null
  /** 最长 255 */
  title: string
}

/** 发消息（Java 的 `SendMessageDTO`） */
export interface SendMessageDTO {
  message: string
  /** 1~50，默认 8 */
  topK?: number
  /** 是否重排，默认 false */
  enableRerank?: boolean
  /** 是否启用求职助手 Agent（Function Calling 多工具调度 + Skills），默认 false */
  enableAgent?: boolean
  /** 是否开启深度思考（更慢、更耗 token），默认 false */
  enableThinking?: boolean
  promptId?: string
}

/** 非流式发消息的返回（Java 的 `SendMessageResultVO`） */
export interface SendMessageResultVO {
  messageId: string
  answer: string
  sources: SourceVO[]
  toolTrace?: ChatToolTraceItem[] | null
  /** 知识库里有没有检索到相关内容 */
  hasContext: boolean
  /** 模型有没有给出回答 */
  hasAnswer: boolean
}

/** RAG 检索（Java 的 `RagSearchDTO`）—— 只检索不生成 */
export interface RagSearchDTO {
  /**
   * 知识库 id。**可以不传** —— 不传 = 搜「我的全部知识库 + 官方智库」。
   * 这是搜索页的主用法：用户不该为了搜一句话先想清楚内容在哪个库。
   * 传了就必须是我有权访问的库，否则 404。
   */
  knowledgeBaseId?: string
  query: string
  /** 1~50，默认 8 */
  topK?: number
  enableRerank?: boolean
}

/**
 * 语义检索命中的片段。
 *
 * ⚠️ 和聊天引用（`SourceVO`）不是一回事：那个只给文件名+页码用于溯源，
 * **不带正文**；搜索页的结果主体就是正文，所以另有此类型。
 */
export interface SearchHitVO {
  documentId: string
  documentName: string
  /** 来源知识库 id / 名 —— 跨库检索时用来标明「这条来自哪个库」 */
  knowledgeBaseId: string | null
  knowledgeBaseName: string | null
  /** 是否来自官方智库 */
  fromSystemKb: boolean
  /** 分块 id —— 取完整原文用 */
  chunkId: string
  chunkIndex: number | null
  /** 页码（当前与 chunkIndex 同值，PDF 才有意义） */
  pageNo: number | null
  /** ★ 片段正文 */
  content: string | null
  /** 相关度 0~1（开启重排时是 rerank 分数，量纲不同但同样落在 0~1） */
  score: number | null
}

/** RAG 检索返回（2026-10-16 起 results 带正文，并新增 searchedKbCount） */
export interface RagSearchResultVO {
  results: SearchHitVO[]
  /** 本次结果是否真的经过 rerank 精排（enableRerank=true 但未配精排模型或降级时为 false） */
  reranked: boolean
  /** 本次实际覆盖的知识库数量 */
  searchedKbCount: number
}

/** 给回答打分（Java 的 `RagFeedbackDTO`） */
export interface RagFeedbackDTO {
  messageId: string
  /** 评价：UP 有帮助 / DOWN 没帮助（后端 @Pattern 只接受这两个值） */
  rating: 'UP' | 'DOWN'
  /** 最长 500 */
  reason?: string
}

/**
 * SSE 流式返回的事件（Java 的 `ChatStreamEvents`）。
 * 标准 RAG 推送 sources / delta / done / error；
 * 开启 Agent 模式（enableAgent=true）时还会穿插推送 tool_call / tool_result。
 */
export interface ChatStreamSourcesEvent {
  sources: SourceVO[]
  hasContext: boolean
  contextTruncated: boolean
}

/** Agent 工具开始调用事件（event: tool_call） */
export interface ChatStreamToolCallEvent {
  callId: string
  toolName: string
  displayName: string
  /** BUILTIN / HTTP_API / MCP_HTTP / SKILL */
  toolType: string
  arguments: Record<string, unknown>
  step: number
}

/** Agent 工具执行完成事件（event: tool_result） */
export interface ChatStreamToolResultEvent {
  callId: string
  toolName: string
  displayName: string
  success: boolean
  durationMs: number
  summary: string
  step: number
}

/** 前端渲染用的单条 Agent 工具调度轨迹（由 tool_call + tool_result 合并而成，兼容垂直分表与历史回放） */
export interface ChatToolTraceItem {
  callId?: string
  id?: string | number
  toolName?: string
  name?: string
  displayName?: string
  toolType?: string
  arguments?: Record<string, unknown>
  input?: string
  step?: number
  status: 'running' | 'success' | 'error' | 'failed' | string
  durationMs?: number | null
  costMs?: number | null
  summary?: string | null
  outputSummary?: string | null
}

/** 增量文本 —— 每次拿一小段，拼起来才是完整回答 */
export interface ChatStreamDeltaEvent {
  text: string
}

export interface ChatStreamDoneEvent {
  messageId: string
  answer: string
  hasAnswer: boolean
}

export interface ChatStreamErrorEvent {
  code: number
  message: string
  traceId: string | null
}
