import { ref, watch } from 'vue'

import {
  BizError,
  type ChatToolTraceItem,
  type ChunkVO,
  type PromptOptionVO,
  type SourceVO,
} from '@mindforge/shared'

import { conversationApi, promptApi, ragApi, streamChat } from '@/api/chat'
import { chunkApi } from '@/api/knowledge'
import type { ChatMessageItem } from '../types/chat.types'

const AGENT_STORAGE_KEY = 'mf_chat_enable_agent'
const THINKING_STORAGE_KEY = 'mf_chat_enable_thinking'

/**
 * 用户是否已经手动选过「求职助手 / 通用顾问」。
 * 用于首次进入对话页时决定默认模式：没选过 + 零简历的新用户默认进求职助手，
 * 否则会落进只查文档的通用顾问，被回答「你还没有上传简历」。
 */
export function hasStoredAgentPreference(): boolean {
  return localStorage.getItem(AGENT_STORAGE_KEY) !== null
}

/**
 * 零简历新用户首次进入对话页、且从未手动选过模式时，是否应默认进「求职助手」。
 *
 * 抽成纯函数是为了能在单测里钉住规则（ChatView 挂载时调用）：
 *   - 只有明确查到 `resumeCount === 0` 才生效；查询失败（null）按「有简历」处理，不误改；
 *   - 用户手动点过开关（localStorage 有值，哪怕是 '0'）就不再替他决定。
 */
export function shouldEnableAgentForNewUser(
  resumeCount: number | null,
  hasStoredPreference: boolean,
): boolean {
  return resumeCount === 0 && !hasStoredPreference
}

function fail(e: unknown, fallback: string): void {
  ElMessage.error(e instanceof BizError ? e.message : fallback)
}

export function useStreamChat() {
  const messages = ref<ChatMessageItem[]>([])
  const loadingDetail = ref(false)

  const input = ref('')
  const sending = ref(false)
  const enableAgent = ref(localStorage.getItem(AGENT_STORAGE_KEY) === '1')
  const enableThinking = ref(localStorage.getItem(THINKING_STORAGE_KEY) === '1')

  watch(enableAgent, (val) => {
    localStorage.setItem(AGENT_STORAGE_KEY, val ? '1' : '0')
  })
  watch(enableThinking, (val) => {
    localStorage.setItem(THINKING_STORAGE_KEY, val ? '1' : '0')
  })

  const streamingText = ref('')
  const streamingSources = ref<SourceVO[]>([])
  const streamingToolTrace = ref<ChatToolTraceItem[]>([])
  const retrieving = ref(true)
  let abortController: AbortController | null = null

  const promptOptions = ref<PromptOptionVO[]>([])
  const selectedPromptId = ref<string>('')

  // 引用溯源
  const chunkVisible = ref(false), chunkLoading = ref(false), chunk = ref<ChunkVO | null>(null)

  async function loadPromptOptions(): Promise<void> {
    try {
      const list = await promptApi.listSelectable('RAG_CHAT')
      promptOptions.value = list ?? []
      const defaultOpt = promptOptions.value.find((p) => p.isDefault) ?? promptOptions.value[0]
      if (defaultOpt && !selectedPromptId.value) {
        selectedPromptId.value = defaultOpt.id
      }
    } catch {
      promptOptions.value = []
    }
  }

  async function loadConversationDetail(id: string, onLoaded?: () => void): Promise<void> {
    loadingDetail.value = true
    try {
      const d = await conversationApi.detail(id)
      messages.value = d.messages.map((m) => ({
        ...m,
        sources: m.sources ?? [],
        toolTrace: m.toolTrace?.length ? m.toolTrace : undefined,
      }))
      onLoaded?.()
    } catch (e) {
      fail(e, '加载对话失败')
    } finally {
      loadingDetail.value = false
    }
  }

  /** 只要输入框有内容且不在生成中就能发 —— 没有会话时由页面先静默建会话 */
  function canSend(): boolean {
    return input.value.trim().length > 0 && !sending.value
  }

  async function onSend(
    activeId: string,
    activeKnowledgeBaseId?: string | null,
    onNeedScroll?: () => void,
    onRefreshSession?: () => Promise<void>,
  ): Promise<void> {
    if (!canSend() || !activeId) return

    const text = input.value.trim()
    const useAgent = enableAgent.value
    input.value = ''
    sending.value = true
    retrieving.value = true
    streamingText.value = ''
    streamingSources.value = []
    streamingToolTrace.value = []

    messages.value.push({
      messageId: `tmp-${Date.now()}`,
      role: 'USER',
      content: text,
      modelName: null,
      sources: [],
      createdAt: new Date().toISOString(),
    })
    onNeedScroll?.()

    abortController = new AbortController()

    try {
      await streamChat(
        activeId,
        {
          message: text,
          enableAgent: useAgent,
          enableThinking: enableThinking.value,
          promptId: selectedPromptId.value || undefined,
        },
        {
          onToolCall: (e) => {
            const existing = streamingToolTrace.value.find((item) => item.callId === e.callId)
            if (!existing) {
              streamingToolTrace.value.push({
                callId: e.callId,
                toolName: e.toolName,
                displayName: e.displayName || e.toolName,
                toolType: e.toolType || 'BUILTIN',
                arguments: e.arguments ?? {},
                step: e.step ?? 1,
                status: 'running',
                durationMs: null,
                summary: null,
              })
            }
            onNeedScroll?.()
          },
          onToolResult: (e) => {
            const target =
              streamingToolTrace.value.find((item) => item.callId === e.callId) ??
              [...streamingToolTrace.value]
                .reverse()
                .find((item) => item.toolName === e.toolName && item.status === 'running')
            if (target) {
              target.status = e.success ? 'success' : 'error'
              target.durationMs = e.durationMs ?? 0
              target.summary = e.summary || (e.success ? '调用完成' : '调用失败')
            } else {
              streamingToolTrace.value.push({
                callId: e.callId || `res-${Date.now()}`,
                toolName: e.toolName,
                displayName: e.displayName || e.toolName,
                toolType: 'BUILTIN',
                arguments: {},
                step: e.step ?? 1,
                status: e.success ? 'success' : 'error',
                durationMs: e.durationMs ?? 0,
                summary: e.summary || '',
              })
            }
            onNeedScroll?.()
          },
          onSources: (e) => {
            streamingSources.value = e.sources
            retrieving.value = false
            if (!useAgent && !e.hasContext && activeKnowledgeBaseId) {
              ElMessage.info('未在知识库中检索到直接相关资料，已为您提供通用专业解答')
            }
          },
          onDelta: (e) => {
            // 收到首字立即关闭思考骨架态并触发平滑滚动跟随，实现 0.5s 内即刻出字
            if (retrieving.value) {
              retrieving.value = false
            }
            streamingText.value += e.text
            onNeedScroll?.()
          },
          onDone: (e) => {
            messages.value.push({
              messageId: e.messageId,
              role: 'ASSISTANT',
              content: e.answer || streamingText.value,
              modelName: null,
              sources: streamingSources.value,
              toolTrace: streamingToolTrace.value.length ? [...streamingToolTrace.value] : undefined,
              createdAt: new Date().toISOString(),
            })
            streamingText.value = ''
            streamingToolTrace.value = []
          },
          onError: (e) => {
            ElMessage.error(e.message || '生成回答失败')
            const errMsg = e.message || '服务异常'
            if (streamingText.value || streamingToolTrace.value.length) {
              messages.value.push({
                messageId: `partial-${Date.now()}`,
                role: 'ASSISTANT',
                content: streamingText.value
                  ? `${streamingText.value}\n\n（生成中断：${errMsg}）`
                  : `（工具调用后生成中断：${errMsg}）`,
                modelName: null,
                sources: streamingSources.value,
                toolTrace: streamingToolTrace.value.length ? [...streamingToolTrace.value] : undefined,
                createdAt: new Date().toISOString(),
              })
              streamingText.value = ''
              streamingToolTrace.value = []
            } else {
              messages.value.push({
                messageId: `err-${Date.now()}`,
                role: 'ASSISTANT',
                content: `⚠️ 生成回答失败：${errMsg}`,
                modelName: null,
                sources: [],
                createdAt: new Date().toISOString(),
              })
            }
          },
        },
        abortController.signal,
      )
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) {
        fail(e, '发送失败，请重试')
      }
      if (streamingText.value || streamingToolTrace.value.length) {
        messages.value.push({
          messageId: `partial-${Date.now()}`,
          role: 'ASSISTANT',
          content: streamingText.value ? `${streamingText.value}\n\n（已停止生成）` : '（已停止生成）',
          modelName: null,
          sources: streamingSources.value,
          toolTrace: streamingToolTrace.value.length ? [...streamingToolTrace.value] : undefined,
          createdAt: new Date().toISOString(),
        })
      } else if (!(e instanceof DOMException && e.name === 'AbortError')) {
        messages.value.push({
          messageId: `err-${Date.now()}`,
          role: 'ASSISTANT',
          content: `⚠️ 发送失败：${e instanceof BizError ? e.message : '网络或服务异常，请重试'}`,
          modelName: null,
          sources: [],
          createdAt: new Date().toISOString(),
        })
      }
    } finally {
      sending.value = false
      retrieving.value = true
      streamingText.value = ''
      streamingSources.value = []
      streamingToolTrace.value = []
      abortController = null
      onNeedScroll?.()
      await onRefreshSession?.()
    }
  }

  function onUseAgentStarter(prompt: string, onTriggerSend: () => void): void {
    if (sending.value) return
    enableAgent.value = true
    input.value = prompt
    onTriggerSend()
  }

  function onStop(): void {
    abortController?.abort()
  }

  async function openSource(s: SourceVO): Promise<void> {
    chunkVisible.value = true
    chunkLoading.value = true
    chunk.value = null
    try {
      chunk.value = await chunkApi.detail(s.chunkId)
    } catch (e) {
      fail(e, '取原文片段失败')
      chunkVisible.value = false
    } finally {
      chunkLoading.value = false
    }
  }

  async function onFeedback(m: { messageId: string }, rating: 'UP' | 'DOWN'): Promise<void> {
    try {
      await ragApi.feedback({ messageId: m.messageId, rating })
      ElMessage.success('已反馈，谢谢')
    } catch (e) {
      fail(e, '反馈失败')
    }
  }

  function abort(): void {
    abortController?.abort()
  }

  return {
    messages, loadingDetail, input, sending, enableAgent, enableThinking, streamingText, streamingSources,
    streamingToolTrace, retrieving, promptOptions, selectedPromptId, chunkVisible, chunkLoading,
    chunk, loadPromptOptions, loadConversationDetail, canSend, onSend, onStop, onUseAgentStarter,
    openSource, onFeedback, abort,
  }
}
