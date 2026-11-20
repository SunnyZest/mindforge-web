import type { ChatToolTraceItem, MessageVO } from '@mindforge/shared'

/** 本地展示消息类型：归一化 sources 与持久化/实时 Agent 工具调度轨迹 */
export type ChatMessageItem = Omit<MessageVO, 'toolTrace'> & {
  toolTrace?: ChatToolTraceItem[]
}
