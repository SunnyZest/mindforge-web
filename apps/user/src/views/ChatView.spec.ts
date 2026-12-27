import ElementPlus from 'element-plus'
import { flushPromises, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { ConversationVO, MessageVO } from '@mindforge/shared'

import { ChatNewDialog } from '@/features/chat'

import ChatView from './ChatView.vue'

/**
 * AI 问答页的整页链路（mount 真实 ChatView + 子组件，Element Plus 用真实插件）。
 *
 * 这里钉住的是线上真的踩过/最容易回归的流程：
 *   1. 零简历新用户进来：不弹「新建对话」，欢迎态直接可输入，默认开求职助手；
 *      首次发送静默建会话（标题取首句）再流式发送；
 *   2. 快捷问题点一下就能开聊，不用先手动输入；
 *   3. 已有会话的老用户：自动打开最近会话，默认仍是通用顾问，不替用户切模式；
 *   4. 从工作台 `?agent=1` 进来强制开求职助手，同样不弹新建窗；
 *   5. 只有带 `?kb=` 进来才弹新建对话让用户确认知识库；
 *   6. 手动关掉求职助手后发送 enableAgent=false 并写入偏好。
 */

const {
  resumeApi,
  conversationApi,
  knowledgeApi,
  chunkApi,
  promptApi,
  ragApi,
  streamChatMock,
  routeState,
  routerMock,
} = vi.hoisted(() => ({
  resumeApi: { page: vi.fn() },
  conversationApi: { page: vi.fn(), detail: vi.fn(), create: vi.fn(), remove: vi.fn() },
  knowledgeApi: { page: vi.fn() },
  chunkApi: { detail: vi.fn() },
  promptApi: { listSelectable: vi.fn() },
  ragApi: { feedback: vi.fn() },
  streamChatMock: vi.fn(),
  routeState: { query: {} as Record<string, string | undefined> },
  routerMock: { push: vi.fn(), replace: vi.fn() },
}))

vi.mock('vue-router', () => ({
  useRoute: () => routeState,
  useRouter: () => routerMock,
}))
vi.mock('@/api/resume', () => ({ resumeApi }))
vi.mock('@/api/chat', () => ({
  conversationApi,
  promptApi,
  ragApi,
  streamChat: streamChatMock,
}))
vi.mock('@/api/knowledge', () => ({ knowledgeApi, chunkApi }))

function conv(overrides: Partial<ConversationVO> = {}): ConversationVO {
  return {
    conversationId: 'c-1',
    knowledgeBaseId: null,
    title: '历史对话',
    modelName: null,
    messageCount: 2,
    createdAt: null,
    updatedAt: '2026-12-26T10:00:00',
    ...overrides,
  }
}

function msg(overrides: Partial<MessageVO> = {}): MessageVO {
  return {
    messageId: 'm-1',
    role: 'ASSISTANT',
    content: '内容',
    modelName: null,
    sources: [],
    createdAt: null,
    ...overrides,
  }
}

function mountChat() {
  return mount(ChatView, { global: { plugins: [ElementPlus] } })
}

function agentButton(wrapper: ReturnType<typeof mountChat>) {
  const button = wrapper.findAll('.agent-toggle').find((b) => b.text().includes('求职助手'))
  if (!button) throw new Error('找不到求职助手开关')
  return button
}

function sendButton(wrapper: ReturnType<typeof mountChat>) {
  const button = wrapper.findAll('.composer button').find((b) => b.text().includes('发送'))
  if (!button) throw new Error('找不到发送按钮')
  return button
}

async function fillAndSend(wrapper: ReturnType<typeof mountChat>, text: string): Promise<void> {
  await wrapper.find('.composer textarea').setValue(text)
  await nextTick()
  await sendButton(wrapper).trigger('click')
  await flushPromises()
  await flushPromises()
}

describe('ChatView（AI 问答整页）', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    routeState.query = {}
    resumeApi.page.mockResolvedValue({ page: 1, pageSize: 1, total: 0, records: [] })
    conversationApi.page.mockResolvedValue({ page: 1, pageSize: 50, total: 0, records: [] })
    conversationApi.create.mockResolvedValue(conv({ conversationId: 'c-new', title: '新对话' }))
    conversationApi.detail.mockResolvedValue({ messages: [] })
    conversationApi.remove.mockResolvedValue(undefined)
    knowledgeApi.page.mockResolvedValue({ page: 1, pageSize: 100, total: 0, records: [] })
    chunkApi.detail.mockResolvedValue({ chunkId: 'chunk-1', content: '原文', documentName: '简历.docx' })
    promptApi.listSelectable.mockResolvedValue([])
    ragApi.feedback.mockResolvedValue(undefined)
    streamChatMock.mockImplementation(
      async (_id: string, _dto: unknown, handlers: { onDelta?: (e: { text: string }) => void; onDone?: (e: { messageId: string; answer: string; hasAnswer: boolean }) => void }) => {
        handlers.onDelta?.({ text: '好的' })
        handlers.onDone?.({ messageId: 'm-assistant', answer: '好的', hasAnswer: true })
      },
    )
  })

  it('零简历新用户：不弹新建窗，欢迎态可输入、默认开求职助手；首条消息静默建会话后流式回答', async () => {
    const wrapper = mountChat()
    await flushPromises()
    await flushPromises()

    expect(resumeApi.page).toHaveBeenCalledWith({ page: 1, pageSize: 1 })
    expect(conversationApi.page).toHaveBeenCalledWith({ page: 1, pageSize: 50 })
    expect(wrapper.findComponent(ChatNewDialog).props('modelValue')).toBe(false)

    expect(agentButton(wrapper).classes()).toContain('agent-toggle--on')
    expect(wrapper.find('.composer__hint').text()).toBe('零简历模式 · 先聊出第一版简历')
    expect(wrapper.find('.chat-empty').exists()).toBe(true)
    const starters = wrapper.findAll('.starter-chip')
    expect(starters).toHaveLength(3)
    expect(starters[0].text()).toContain('简历框架')

    await fillAndSend(wrapper, '我是2026届，想投 Java 后端')

    expect(conversationApi.create).toHaveBeenCalledWith({ title: '我是2026届，想投 Java 后端' })
    expect(streamChatMock).toHaveBeenCalledTimes(1)
    const [conversationId, dto] = streamChatMock.mock.calls[0]
    expect(conversationId).toBe('c-new')
    expect(dto).toEqual({
      message: '我是2026届，想投 Java 后端',
      enableAgent: true,
      enableThinking: false,
      promptId: undefined,
    })
    expect(wrapper.find('.msg--user').text()).toContain('我是2026届，想投 Java 后端')
    expect(wrapper.find('.msg--assistant').text()).toContain('好的')
    // 全程没走过「新建对话」弹窗（只有带 ?kb 才走）
    expect(knowledgeApi.page).not.toHaveBeenCalled()
    wrapper.unmount()
  }, 20_000)

  it('零简历新用户点快捷问题即可开聊：自动带着该问题建会话并发送', async () => {
    const wrapper = mountChat()
    await flushPromises()

    const firstStarter = wrapper.findAll('.starter-chip')[0]
    const prompt = firstStarter.text()
    await firstStarter.trigger('click')
    await flushPromises()
    await flushPromises()

    expect(conversationApi.create).toHaveBeenCalledTimes(1)
    const createArg = conversationApi.create.mock.calls[0][0] as { title: string }
    // 标题取首句并截断到 24 字 + 省略号
    expect(createArg.title.endsWith('…')).toBe(true)
    expect(createArg.title.length).toBe(25)
    expect(streamChatMock).toHaveBeenCalledTimes(1)
    expect(streamChatMock.mock.calls[0][1].message).toBe(prompt)
    expect(streamChatMock.mock.calls[0][1].enableAgent).toBe(true)
    expect(wrapper.find('.msg--assistant').text()).toContain('好的')
    wrapper.unmount()
  }, 20_000)

  it('已有简历与会话的老用户：自动打开最近会话，默认仍是通用顾问', async () => {
    resumeApi.page.mockResolvedValue({ page: 1, pageSize: 1, total: 3, records: [] })
    conversationApi.page.mockResolvedValue({
      page: 1,
      pageSize: 50,
      total: 1,
      records: [conv({ conversationId: 'c-1', title: '历史对话' })],
    })
    conversationApi.detail.mockResolvedValue({
      messages: [
        msg({ messageId: 'm-u', role: 'USER', content: '旧问题' }),
        msg({ messageId: 'm-a', role: 'ASSISTANT', content: '旧回答' }),
      ],
    })

    const wrapper = mountChat()
    await flushPromises()
    await flushPromises()

    expect(conversationApi.detail).toHaveBeenCalledWith('c-1')
    expect(wrapper.find('.msg--user').text()).toBe('旧问题')
    expect(wrapper.find('.msg--assistant').text()).toContain('旧回答')
    expect(wrapper.find('.chat-empty').exists()).toBe(false)
    expect(agentButton(wrapper).classes()).not.toContain('agent-toggle--on')
    expect(wrapper.find('.composer__hint').text()).toBe('通用顾问 · 不读取简历与职位')
    expect(promptApi.listSelectable).toHaveBeenCalledWith('RAG_CHAT')
    expect(streamChatMock).not.toHaveBeenCalled()
    wrapper.unmount()
  }, 20_000)

  it('从工作台带 ?agent=1 进入（有简历、无会话）：强制开求职助手，仍不弹新建窗', async () => {
    routeState.query = { agent: '1' }
    resumeApi.page.mockResolvedValue({ page: 1, pageSize: 1, total: 2, records: [] })

    const wrapper = mountChat()
    await flushPromises()
    await flushPromises()

    expect(agentButton(wrapper).classes()).toContain('agent-toggle--on')
    expect(wrapper.find('.composer__hint').text()).toBe('基于看板、简历、错题本回答')
    expect(wrapper.findComponent(ChatNewDialog).props('modelValue')).toBe(false)
    expect(wrapper.find('.chat-empty').exists()).toBe(true)
    // 有简历的账号仍用原来的三条快捷问题
    expect(wrapper.findAll('.starter-chip')[0].text()).toContain('最近投了哪些岗位')
    wrapper.unmount()
  }, 20_000)

  it('只有带 ?kb= 从知识库进入且无会话时：弹新建对话确认知识库', async () => {
    routeState.query = { kb: 'kb-1' }
    knowledgeApi.page.mockResolvedValue({
      page: 1,
      pageSize: 100,
      total: 1,
      records: [{ id: 'kb-1', name: '我的资料库', isSystem: 0, description: null, documentCount: 3 }],
    })

    const wrapper = mountChat()
    await flushPromises()
    await flushPromises()

    expect(knowledgeApi.page).toHaveBeenCalledWith({ page: 1, pageSize: 100 })
    const dialog = wrapper.findComponent(ChatNewDialog)
    expect(dialog.props('modelValue')).toBe(true)
    expect(dialog.props('kbs')).toHaveLength(1)
    expect(dialog.props('initialKnowledgeBaseId')).toBe('kb-1')
    wrapper.unmount()
  }, 20_000)

  it('手动关掉求职助手后发送：enableAgent=false 并记住手动偏好（写 localStorage）', async () => {
    const wrapper = mountChat()
    await flushPromises()
    expect(agentButton(wrapper).classes()).toContain('agent-toggle--on')

    await agentButton(wrapper).trigger('click')
    await nextTick()
    expect(agentButton(wrapper).classes()).not.toContain('agent-toggle--on')
    expect(wrapper.find('.composer__hint').text()).toBe('通用顾问 · 不读取简历与职位')

    await fillAndSend(wrapper, '换个方式问')

    expect(streamChatMock).toHaveBeenCalledTimes(1)
    expect(streamChatMock.mock.calls[0][1].enableAgent).toBe(false)
    expect(localStorage.getItem('mf_chat_enable_agent')).toBe('0')
    wrapper.unmount()
  }, 20_000)
})
