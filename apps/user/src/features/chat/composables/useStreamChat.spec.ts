import { nextTick } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { BizError, type SourceVO } from '@mindforge/shared'

import { elMessage } from '@/test/helpers'

const { conversationApi, promptApi, ragApi, streamChatMock, chunkApi } = vi.hoisted(() => ({
  conversationApi: { detail: vi.fn(), page: vi.fn(), create: vi.fn(), remove: vi.fn() },
  promptApi: { listSelectable: vi.fn() },
  ragApi: { feedback: vi.fn() },
  streamChatMock: vi.fn(),
  chunkApi: { detail: vi.fn() },
}))

vi.mock('@/api/chat', () => ({
  conversationApi,
  promptApi,
  ragApi,
  streamChat: streamChatMock,
}))
vi.mock('@/api/knowledge', () => ({ chunkApi }))

import type { ChatStreamHandlers } from '@/features/chat/api/chat.api'

import {
  hasStoredAgentPreference,
  shouldEnableAgentForNewUser,
  useStreamChat,
} from './useStreamChat'

const SOURCE: SourceVO = {
  chunkId: 'chunk-1',
  documentId: 'doc-1',
  documentName: '简历.docx',
  score: 0.92,
  pageNo: 1,
}

/**
 * 可控的流：mock 返回一个等测试手动 release 的 Promise，这样才有机会在
 * 「流进行中」检查 sending / streamingText / 轨迹，再逐个触发事件。
 */
function captureHandlers(): {
  handlers: () => ChatStreamHandlers
  release: () => void
} {
  let captured: ChatStreamHandlers | undefined
  let release!: () => void
  streamChatMock.mockImplementation((_id: string, _dto: unknown, handlers: ChatStreamHandlers) => {
    captured = handlers
    return new Promise<void>((resolve) => {
      release = resolve
    })
  })
  return { handlers: () => captured as ChatStreamHandlers, release: () => release() }
}

async function waitStreamStarted(): Promise<void> {
  await vi.waitFor(() => expect(streamChatMock).toHaveBeenCalledTimes(1))
}

describe('shouldEnableAgentForNewUser（零简历默认模式规则）', () => {
  it('零简历且从未手动选过：默认进求职助手', () => {
    expect(shouldEnableAgentForNewUser(0, false)).toBe(true)
  })

  it('用户手动点过开关（哪怕是关）：不再替他改', () => {
    expect(shouldEnableAgentForNewUser(0, true)).toBe(false)
  })

  it('有简历的用户：保持各自默认，不强行切到求职助手', () => {
    expect(shouldEnableAgentForNewUser(1, false)).toBe(false)
  })

  it('简历数没查到（null）：按有简历处理，不误改', () => {
    expect(shouldEnableAgentForNewUser(null, false)).toBe(false)
  })
})

describe('useStreamChat', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
    conversationApi.detail.mockReset()
    promptApi.listSelectable.mockReset()
    streamChatMock.mockReset()
  })

  describe('模式开关与 zero-session 发送门槛', () => {
    it('没有 activeId 也能输入（canSend 只看文字与发送状态）', () => {
      const chat = useStreamChat()
      expect(chat.canSend()).toBe(false)

      chat.input.value = '   '
      expect(chat.canSend()).toBe(false)

      chat.input.value = '帮我改简历'
      expect(chat.canSend()).toBe(true)
    })

    it('onSend 没有 activeId：直接返回，不调流式接口、不追加消息', async () => {
      const chat = useStreamChat()
      chat.input.value = '你好'

      await chat.onSend('')

      expect(streamChatMock).not.toHaveBeenCalled()
      expect(chat.messages.value).toHaveLength(0)
      expect(chat.input.value).toBe('你好')
    })

    it('onSend 输入为空：直接返回', async () => {
      const chat = useStreamChat()
      await chat.onSend('conv-1')
      expect(streamChatMock).not.toHaveBeenCalled()
    })

    it('enableAgent 初始值读 localStorage，变化后写回；手动选过会被记住', async () => {
      expect(hasStoredAgentPreference()).toBe(false)

      localStorage.setItem('mf_chat_enable_agent', '1')
      const chat = useStreamChat()
      expect(chat.enableAgent.value).toBe(true)
      expect(hasStoredAgentPreference()).toBe(true)

      localStorage.clear()
      const chat2 = useStreamChat()
      expect(chat2.enableAgent.value).toBe(false)

      chat2.enableAgent.value = true
      await nextTick()
      expect(localStorage.getItem('mf_chat_enable_agent')).toBe('1')

      chat2.enableAgent.value = false
      await nextTick()
      expect(localStorage.getItem('mf_chat_enable_agent')).toBe('0')
      expect(hasStoredAgentPreference()).toBe(true)
    })
  })

  describe('onSend 流式回调', () => {
    it('正常流：用户消息立即上屏；delta 累积；done 落成助手消息并带上来源与轨迹', async () => {
      const onNeedScroll = vi.fn()
      const onRefreshSession = vi.fn().mockResolvedValue(undefined)
      streamChatMock.mockImplementation(
        async (_id: string, dto: unknown, handlers: ChatStreamHandlers) => {
          expect(dto).toEqual({
            message: '这条消息会很长最多截断到二十四个字',
            enableAgent: false,
            enableThinking: false,
            promptId: undefined,
          })
          handlers.onSources?.({ sources: [SOURCE], hasContext: true, contextTruncated: false })
          handlers.onToolCall?.({
            callId: 'call-1',
            toolName: 'list_user_resumes',
            displayName: '查简历',
            toolType: 'BUILTIN',
            arguments: {},
            step: 1,
          })
          handlers.onToolResult?.({
            callId: 'call-1',
            toolName: 'list_user_resumes',
            displayName: '查简历',
            success: true,
            durationMs: 25,
            summary: '找到 1 份',
            step: 1,
          })
          handlers.onDelta?.({ text: '第一段' })
          handlers.onDelta?.({ text: '第二段' })
          handlers.onDone?.({ messageId: 'msg-done', answer: '', hasAnswer: true })
        },
      )
      const chat = useStreamChat()
      chat.input.value = '  这条消息会很长最多截断到二十四个字  '

      await chat.onSend('conv-1', null, onNeedScroll, onRefreshSession)

      const msgs = chat.messages.value
      expect(msgs).toHaveLength(2)
      expect(msgs[0]).toMatchObject({ role: 'USER', content: '这条消息会很长最多截断到二十四个字' })
      expect(msgs[1]).toMatchObject({
        messageId: 'msg-done',
        role: 'ASSISTANT',
        content: '第一段第二段',
        sources: [SOURCE],
      })
      expect(msgs[1].toolTrace?.[0]).toMatchObject({
        callId: 'call-1',
        toolName: 'list_user_resumes',
        status: 'success',
        durationMs: 25,
        summary: '找到 1 份',
      })
      expect(chat.input.value).toBe('')
      expect(chat.sending.value).toBe(false)
      expect(chat.streamingText.value).toBe('')
      expect(chat.streamingToolTrace.value).toEqual([])
      expect(onNeedScroll).toHaveBeenCalled()
      expect(onRefreshSession).toHaveBeenCalledTimes(1)
      expect(streamChatMock.mock.calls[0][0]).toBe('conv-1')
      expect(streamChatMock.mock.calls[0][3]).toBeInstanceOf(AbortSignal)
    })

    it('通用顾问 + 绑定知识库但未命中：提示已改用通用解答；sources 到达即结束等待态', async () => {
      const { handlers, release } = captureHandlers()
      const chat = useStreamChat()
      chat.input.value = '问个问题'

      const pending = chat.onSend('conv-1', 'kb-9')
      await waitStreamStarted()
      expect(chat.sending.value).toBe(true)
      handlers().onSources?.({ sources: [], hasContext: false, contextTruncated: false })

      expect(chat.retrieving.value).toBe(false)
      expect(elMessage.info).toHaveBeenCalledWith(
        '未在知识库中检索到直接相关资料，已为您提供通用专业解答',
      )
      handlers().onDone?.({ messageId: 'm1', answer: '回答', hasAnswer: true })
      release()
      await pending
      expect(chat.messages.value[1].content).toBe('回答')
    })

    it('工具回调没有对应 callId 时：按 toolName 匹配进行中的那条，兜底再补一条轨迹', async () => {
      const { handlers, release } = captureHandlers()
      const chat = useStreamChat()
      chat.input.value = '查一下'

      let traceDuringStream: unknown[] = []
      chat.enableAgent.value = true
      const pending = chat.onSend('conv-1')
      await waitStreamStarted()

      handlers().onToolCall?.({
        callId: 'c1',
        toolName: 'query_user_jobs',
        displayName: '查职位',
        toolType: 'BUILTIN',
        arguments: {},
        step: 1,
      })
      handlers().onToolResult?.({
        callId: '',
        toolName: 'query_user_jobs',
        displayName: '查职位',
        success: false,
        durationMs: 12,
        summary: '',
        step: 1,
      })
      traceDuringStream = chat.streamingToolTrace.value.map((t) => ({
        callId: t.callId,
        status: t.status,
        summary: t.summary,
      }))
      handlers().onDone?.({ messageId: 'm2', answer: '好了', hasAnswer: true })
      release()
      await pending

      expect(traceDuringStream).toEqual([
        { callId: 'c1', status: 'error', summary: '调用失败' },
      ])
    })

    it('后端推 error 事件：有半截内容时保留并标注「生成中断」', async () => {
      const { handlers, release } = captureHandlers()
      const chat = useStreamChat()
      chat.input.value = '你好'
      const pending = chat.onSend('conv-1')
      await waitStreamStarted()

      handlers().onDelta?.({ text: '半截回答' })
      expect(chat.streamingText.value).toBe('半截回答')
      handlers().onError?.({ code: 50002, message: '模型超时', traceId: null })
      release()
      await pending

      expect(elMessage.error).toHaveBeenCalledWith('模型超时')
      const partial = chat.messages.value[1]
      expect(partial.content).toContain('半截回答')
      expect(partial.content).toContain('生成中断：模型超时')
      expect(partial.messageId.startsWith('partial-')).toBe(true)
      expect(chat.sending.value).toBe(false)
    })

    it('error 事件且还没有任何输出：给出失败占位消息', async () => {
      const { handlers, release } = captureHandlers()
      const chat = useStreamChat()
      chat.input.value = '你好'
      const pending = chat.onSend('conv-1')
      await waitStreamStarted()

      handlers().onError?.({ code: 50002, message: '模型超时', traceId: null })
      release()
      await pending

      expect(chat.messages.value[1].content).toBe('⚠️ 生成回答失败：模型超时')
    })

    it('streamChat 抛 BizError：追加「发送失败」气泡并提示后端原文', async () => {
      streamChatMock.mockRejectedValueOnce(new BizError(50001, 'AI 服务繁忙'))
      const chat = useStreamChat()
      chat.input.value = '你好'

      await chat.onSend('conv-1')

      expect(elMessage.error).toHaveBeenCalledWith('AI 服务繁忙')
      expect(chat.messages.value[1].content).toBe('⚠️ 发送失败：AI 服务繁忙')
      expect(chat.sending.value).toBe(false)
    })

    it('streamChat 抛普通异常：提示重试，不暴露技术细节', async () => {
      streamChatMock.mockRejectedValueOnce(new Error('Failed to fetch'))
      const chat = useStreamChat()
      chat.input.value = '你好'

      await chat.onSend('conv-1')

      expect(elMessage.error).toHaveBeenCalledWith('发送失败，请重试')
      expect(chat.messages.value[1].content).toBe('⚠️ 发送失败：网络或服务异常，请重试')
    })

    it('用户点停止（AbortError）：不加错误气泡、不弹错误提示', async () => {
      let rejectStream!: (err: unknown) => void
      let capturedSignal: AbortSignal | undefined
      streamChatMock.mockImplementationOnce(
        (_id: string, _dto: unknown, _h: ChatStreamHandlers, signal?: AbortSignal) => {
          capturedSignal = signal
          return new Promise<void>((_, reject) => {
            rejectStream = reject
          })
        },
      )
      const chat = useStreamChat()
      chat.input.value = '长回答'

      const pending = chat.onSend('conv-1')
      await vi.waitFor(() => expect(streamChatMock).toHaveBeenCalledTimes(1))
      expect(chat.sending.value).toBe(true)
      // 发送中不允许再次提交
      chat.input.value = '再来一条'
      expect(chat.canSend()).toBe(false)

      chat.onStop()
      expect(capturedSignal?.aborted).toBe(true)
      rejectStream(new DOMException('The user aborted a request.', 'AbortError'))
      await pending

      expect(chat.messages.value).toHaveLength(1)
      expect(chat.messages.value[0].role).toBe('USER')
      expect(elMessage.error).not.toHaveBeenCalled()
      expect(chat.sending.value).toBe(false)
    })
  })

  describe('快捷问题 / 会话详情 / 引用原文 / 反馈', () => {
    it('onUseAgentStarter：自动切到求职助手、回填输入并触发发送；发送中不响应', async () => {
      const chat = useStreamChat()
      const trigger = vi.fn()

      chat.onUseAgentStarter('帮我看看最近投了哪些岗位', trigger)
      expect(chat.enableAgent.value).toBe(true)
      expect(chat.input.value).toBe('帮我看看最近投了哪些岗位')
      expect(trigger).toHaveBeenCalledTimes(1)

      chat.sending.value = true
      chat.onUseAgentStarter('另一条', trigger)
      expect(trigger).toHaveBeenCalledTimes(1)
      expect(chat.input.value).toBe('帮我看看最近投了哪些岗位')
    })

    it('loadConversationDetail：补齐 sources / toolTrace 默认值，并回调 onLoaded；失败时提示', async () => {
      conversationApi.detail.mockResolvedValueOnce({
        messages: [
          { messageId: 'm1', role: 'USER', content: '你好', createdAt: null },
          { messageId: 'm2', role: 'ASSISTANT', content: '在的', sources: [SOURCE], createdAt: null },
        ],
      })
      const chat = useStreamChat()
      const onLoaded = vi.fn()

      await chat.loadConversationDetail('conv-1', onLoaded)

      expect(chat.messages.value).toHaveLength(2)
      expect(chat.messages.value[0].sources).toEqual([])
      expect(chat.messages.value[0].toolTrace).toBeUndefined()
      expect(chat.messages.value[1].sources).toEqual([SOURCE])
      expect(chat.loadingDetail.value).toBe(false)
      expect(onLoaded).toHaveBeenCalledTimes(1)

      conversationApi.detail.mockRejectedValueOnce(new BizError(40401, '会话不存在'))
      await chat.loadConversationDetail('conv-404')
      expect(elMessage.error).toHaveBeenCalledWith('会话不存在')
      expect(chat.loadingDetail.value).toBe(false)
    })

    it('loadPromptOptions：默认选中 isDefault 的那项；失败时置空不抛错', async () => {
      promptApi.listSelectable.mockResolvedValueOnce([
        { id: 'p2', name: '风格二', isDefault: false },
        { id: 'p1', name: '风格一', isDefault: true },
      ])
      const chat = useStreamChat()

      await chat.loadPromptOptions()
      expect(promptApi.listSelectable).toHaveBeenCalledWith('RAG_CHAT')
      expect(chat.promptOptions.value).toHaveLength(2)
      expect(chat.selectedPromptId.value).toBe('p1')

      promptApi.listSelectable.mockRejectedValueOnce(new Error('boom'))
      const chat2 = useStreamChat()
      await chat2.loadPromptOptions()
      expect(chat2.promptOptions.value).toEqual([])
    })

    it('openSource：成功展示原文片段；失败提示并关闭弹层', async () => {
      chunkApi.detail.mockResolvedValueOnce({ chunkId: 'chunk-1', content: '原文' })
      const chat = useStreamChat()

      await chat.openSource(SOURCE)
      expect(chat.chunkVisible.value).toBe(true)
      expect(chat.chunk.value).toEqual({ chunkId: 'chunk-1', content: '原文' })
      expect(chat.chunkLoading.value).toBe(false)

      chunkApi.detail.mockRejectedValueOnce(new BizError(40401, '片段不存在'))
      await chat.openSource(SOURCE)
      expect(elMessage.error).toHaveBeenCalledWith('片段不存在')
      expect(chat.chunkVisible.value).toBe(false)
    })

    it('onFeedback：成功提示感谢；失败提示后端原因', async () => {
      ragApi.feedback.mockResolvedValueOnce(undefined)
      const chat = useStreamChat()

      await chat.onFeedback({ messageId: 'm1' }, 'UP')
      expect(ragApi.feedback).toHaveBeenCalledWith({ messageId: 'm1', rating: 'UP' })
      expect(elMessage.success).toHaveBeenCalledWith('已反馈，谢谢')

      ragApi.feedback.mockRejectedValueOnce(new BizError(40401, '消息不存在'))
      await chat.onFeedback({ messageId: 'm1' }, 'DOWN')
      expect(elMessage.error).toHaveBeenCalledWith('消息不存在')
    })
  })

  it('retrieving 在 onSend 开始时被置回 true（新一轮回答重新进入等待态）', async () => {
    const { handlers, release } = captureHandlers()
    const chat = useStreamChat()
    chat.retrieving.value = false
    chat.input.value = '再来一次'

    const pending = chat.onSend('conv-1')
    await waitStreamStarted()
    expect(chat.retrieving.value).toBe(true)
    handlers().onDelta?.({ text: 'A' })
    expect(chat.retrieving.value).toBe(false)
    handlers().onDone?.({ messageId: 'm3', answer: 'A', hasAnswer: true })
    release()
    await pending
  })
})
