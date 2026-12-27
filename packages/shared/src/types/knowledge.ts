/**
 * 用户端：知识库与文档。
 *
 * 从原 `types.ts` 按业务域拆出；对外仍由 `types/index.ts` 统一导出，
 * 使用方继续 `import type { ... } from '@mindforge/shared'`。
 */

import type { ChunkStatus, ParseStatus, VectorStatus } from './admin-knowledge'

// ============================================================================
//  用户端 —— 知识库 / 文档 / 分块
//  对着 Java 的 pojo/vo/KnowledgeBase*.java、Document*.java、ChunkVO.java
//  和 pojo/dto/KnowledgeBase*.java 核过。
// ============================================================================

/** 知识库（Java 的 `KnowledgeBaseVO`）—— 列表和详情是同一个 VO */
export interface KnowledgeBaseVO {
  id: string
  name: string
  description: string | null
  status: number
  /** 是否官方系统全局智库：1 是 / 0 否 */
  isSystem?: number
  documentCount: number | null
  createdAt: string | null
  updatedAt: string | null
}

/** 创建知识库（Java 的 `KnowledgeBaseCreateDTO`） */
export interface KnowledgeBaseCreateDTO {
  /** 必填，最长 100 */
  name: string
  /** 最长 500 */
  description?: string
}

/** 修改知识库（Java 的 `KnowledgeBaseUpdateDTO`）—— 无必填项，「传了才改」 */
export interface KnowledgeBaseUpdateDTO {
  name?: string
  description?: string
  status?: number
}

/** 网页 URL 导入请求（Java 的 `ImportUrlDTO`） */
export interface ImportUrlDTO {
  url: string
}

/** 知识库统计（Java 的 `KnowledgeBaseStatsVO`）—— 注意是 Long，不是 Integer */
export interface KnowledgeBaseStatsVO {
  documentCount: number
  chunkCount: number
  /** 处理完成的文档数 */
  completedDocuments: number
  /** 处理失败的文档数 */
  failedDocuments: number
}

/** 文档（Java 的 `DocumentVO`） */
export interface DocumentVO {
  documentId: string
  knowledgeBaseId: string
  fileName: string
  fileType: string | null
  fileSize: number | null
  /** 总状态：UPLOADED / PARSING / PARSED / CHUNKED / COMPLETED / FAILED */
  status: string
  parseStatus: ParseStatus | null
  chunkStatus: ChunkStatus | null
  vectorStatus: VectorStatus | null
  errorMessage: string | null
  pageCount: number | null
  /**
   * 预签名下载地址（1 小时有效）。
   *
   * ⚠️ **只有详情接口会返回**，列表里恒为 null —— 列表一页 20 条，
   *    每条都要查一次 sys_file 去签名，那是 N+1，而列表页用不到这个地址。
   *    所以列表里点下载要先取一次详情。
   *
   * ⚠️ 可空还有另一个原因：**网页导入的文档没有文件对象**（没有 `fileId`），
   *    本来就没有东西可下。别把 null 当成「加载失败」。
   */
  downloadUrl?: string | null
  createdAt: string | null
}

/** 文档处理状态（Java 的 `DocumentStatusVO`）—— 轮询用，比 DocumentVO 窄 */
export interface DocumentStatusVO {
  documentId: string
  status: string
  parseStatus: ParseStatus | null
  chunkStatus: ChunkStatus | null
  vectorStatus: VectorStatus | null
  errorMessage: string | null
  updatedAt: string | null
}
