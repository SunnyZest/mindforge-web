/** 知识库文档的展示常量（上传允许的扩展名、总状态、三个处理阶段）。 */

/** 和 Java `UploadConstants.DOCUMENT_EXT` 逐字对齐 */
export const DOCUMENT_ACCEPT = '.pdf,.docx,.txt,.md,.markdown,.html,.htm'

/** 总状态 */
export const DOCUMENT_STATUS_TEXT: Record<string, string> = {
  UPLOADED: '待处理',
  PARSING: '处理中',
  PARSED: '已解析',
  CHUNKED: '已分段',
  COMPLETED: '已完成',
  FAILED: '失败',
}

export const DOCUMENT_STATUS_TONE: Record<
  string,
  'neutral' | 'warning' | 'success' | 'danger'
> = {
  UPLOADED: 'neutral',
  PARSING: 'warning',
  PARSED: 'warning',
  CHUNKED: 'warning',
  COMPLETED: 'success',
  FAILED: 'danger',
}

/** 三个子阶段的中文名 */
export const DOCUMENT_STAGES: {
  key: 'parseStatus' | 'chunkStatus' | 'vectorStatus'
  label: string
}[] = [
  { key: 'parseStatus', label: '解析' },
  { key: 'chunkStatus', label: '分段' },
  { key: 'vectorStatus', label: '索引' },
]

export const DOCUMENT_STAGE_TEXT: Record<string, string> = {
  PENDING: '等待',
  PARSING: '进行中',
  CHUNKING: '进行中',
  EMBEDDING: '进行中',
  SUCCESS: '完成',
  FAILED: '失败',
}
