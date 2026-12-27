/**
 * 管理端：知识库 / 文档 / 分块。
 *
 * 从原 `types.ts` 按业务域拆出；对外仍由 `types/index.ts` 统一导出，
 * 使用方继续 `import type { ... } from '@mindforge/shared'`。
 */

import type { PageQuery } from './common'

/** 管理端知识库列表项（Java 的 `AdminKnowledgeBaseVO`）—— 比用户端多带归属人与容量统计 */
export interface AdminKnowledgeBaseVO {
  id: string
  userId: string
  username: string | null
  /** 归属人昵称，未设置为 null */
  ownerNickname: string | null
  name: string
  description: string | null
  /** 1 正常 / 0 禁用 */
  status: number
  /** 是否官方系统全局智库：1 是 / 0 否 */
  isSystem?: number
  /** 文档数（实时统计，不是表里的冗余字段） */
  documentCount: number
  /** 库内文档总字节数（只算未删除的文档） */
  totalBytes: number
  /** 最近一次上传文档的时间，空库为 null */
  lastDocumentAt: string | null
  createdAt: string | null
  updatedAt: string | null
}

export interface AdminKnowledgeBaseQuery extends PageQuery {
  status?: number
  userId?: string | number
}

/** 文档处理流水线的三段状态 —— 后端各自独立推进，失败互不影响 */
export type ParseStatus = 'PENDING' | 'PARSING' | 'SUCCESS' | 'FAILED'

export type ChunkStatus = 'PENDING' | 'CHUNKING' | 'SUCCESS' | 'FAILED'

export type VectorStatus = 'PENDING' | 'EMBEDDING' | 'SUCCESS' | 'FAILED'

/** 管理端文档列表项（Java 的 `AdminDocumentVO`） */
export interface AdminDocumentVO {
  documentId: string
  knowledgeBaseId: string
  knowledgeBaseName: string | null
  userId: string
  username: string | null
  fileName: string
  /** 扩展名（大写），如 PDF */
  fileType: string | null
  /** 字节 */
  fileSize: number
  /** 文件记录 id（sys_file）；网页导入的文档为 null */
  fileId: string | null
  /** 三段状态聚合后的总状态 */
  status: string
  parseStatus: ParseStatus | null
  chunkStatus: ChunkStatus | null
  vectorStatus: VectorStatus | null
  errorMessage: string | null
  pageCount: number | null
  createdAt: string | null
  /** 最后更新时间（状态回写会刷新它） */
  updatedAt: string | null
  /** 分块数 —— ⚠️ 只有详情接口返回，列表里是 null */
  chunkCount: number | null
  /** 预签名下载地址 —— ⚠️ 只有详情接口返回（1 小时有效）；网页导入的文档为 null */
  downloadUrl: string | null
  /** 上传到完成的耗时（毫秒）—— ⚠️ 只有详情接口返回，且仅 COMPLETED 时有值（含排队时间） */
  processDurationMs: number | null
}

export interface AdminDocumentQuery extends PageQuery {
  knowledgeBaseId?: string | number
  userId?: string | number
  status?: string
}

export interface DocumentStatusUpdateDTO {
  parseStatus?: ParseStatus
  chunkStatus?: ChunkStatus
  vectorStatus?: VectorStatus
  /** 失败原因；传空字符串 = 清空，传 null = 不改 */
  errorMessage?: string
  /** 页数；null = 不改 */
  pageCount?: number
}

/** 分块（Java 的 `ChunkVO`）—— 引用溯源就是靠它指回文档 */
export interface ChunkVO {
  chunkId: string
  documentId: string
  /** 所属文档的文件名 —— 溯源时展示「来自哪个文档」 */
  documentName: string | null
  knowledgeBaseId: string
  /** 从 0 开始。⚠️ Java 侧是 Integer，理论上可空 */
  chunkIndex: number | null
  content: string
  /** 估算值，仅用于展示，不影响检索。同上，可空 */
  tokenCount: number | null
  /** 所在页码，仅 PDF 有值 */
  pageNo: number | null
}

/* ============================================================
   管理端 · AI 模型配置
   ============================================================ */
