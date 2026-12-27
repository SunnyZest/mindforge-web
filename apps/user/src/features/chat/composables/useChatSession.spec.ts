import { beforeEach, describe, expect, it, vi } from 'vitest'

import { BizError, type ConversationVO } from '@mindforge/shared'

import { elMessage, elMessageBox } from '@/test/helpers'

const { conversationApi, knowledgeApi } = vi.hoisted(() => ({
  conversationApi: { page: vi.fn(), create: vi.fn(), remove: vi.fn() },
  knowledgeApi: { page: vi.fn() },
}))

vi.mock('@/api/chat', () => ({ conversationApi }))
vi.mock('@/api/knowledge', () => ({ knowledgeApi }))

import { useChatSession } from './useChatSession'

function conv(id: string, title = '对话'): ConversationVO {
  return {
    conversationId: id,
    knowledgeBaseId: null,
    title,
    modelName: null,
    messageCount: 0,
    createdAt: null,
    updatedAt: null,
  }
}

describe('useChatSession', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    conversationApi.page.mockResolvedValue({ page: 1, pageSize: 50, total: 0, records: [] })
  })

  describe('quickCreate（零门槛开聊：首次发送静默建会话）', () => {
    it('用首句做标题：压缩空白、超过 24 字截断加省略号；创建后设为当前会话并刷新列表', async () => {
      const long = '第一行内容\n\n第二行内容，然后继续把这句话拉长到超过二十四个字符为止'
      conversationApi.create.mockResolvedValueOnce(conv('c-new', '第一行内容 第二行内容'))
      conversationApi.page.mockResolvedValueOnce({
        page: 1,
        pageSize: 50,
        total: 1,
        records: [conv('c-new', '第一行内容 第二行内容')],
      })
      const session = useChatSession()

      const id = await session.quickCreate(long)

      expect(id).toBe('c-new')
      expect(conversationApi.create).toHaveBeenCalledWith({
        title: `${long.replace(/\s+/g, ' ').trim().slice(0, 24)}…`,
      })
      expect(conversationApi.page).toHaveBeenCalledTimes(1)
      expect(session.activeId.value).toBe('c-new')
      expect(session.activeConv.value?.conversationId).toBe('c-new')
    })

    it('标题长度边界：正好 24 字不加省略号，25 字才截断', async () => {
      const session = useChatSession()
      const exact = '一'.repeat(24)
      conversationApi.create.mockResolvedValue(conv('c-1', exact))

      await session.quickCreate(exact)
      expect(conversationApi.create).toHaveBeenLastCalledWith({ title: exact })

      await session.quickCreate('一'.repeat(25))
      expect(conversationApi.create).toHaveBeenLastCalledWith({ title: `${'一'.repeat(24)}…` })
    })

    it('全是空白时用兜底标题「新对话」', async () => {
      conversationApi.create.mockResolvedValueOnce(conv('c-1', '新对话'))
      const session = useChatSession()

      await session.quickCreate('   \n  ')

      expect(conversationApi.create).toHaveBeenCalledWith({ title: '新对话' })
    })

    it('创建失败：提示错误、返回空串、不改 activeId（调用方据此中止发送）', async () => {
      conversationApi.create.mockRejectedValueOnce(new BizError(50001, '创建对话失败'))
      const session = useChatSession()

      const id = await session.quickCreate('帮我看看简历')

      expect(id).toBe('')
      expect(elMessage.error).toHaveBeenCalledWith('创建对话失败')
      expect(session.activeId.value).toBe('')
    })
  })

  describe('loadConversations / 删除 / 新建', () => {
    it('加载列表填充 records，结束后 convLoading 复位；失败给出通用提示', async () => {
      conversationApi.page.mockResolvedValueOnce({
        page: 1,
        pageSize: 50,
        total: 2,
        records: [conv('c1', 'A'), conv('c2', 'B')],
      })
      const session = useChatSession()

      await session.loadConversations()
      expect(session.conversations.value).toHaveLength(2)
      expect(session.convLoading.value).toBe(false)

      conversationApi.page.mockRejectedValueOnce(new Error('network'))
      await session.loadConversations()
      expect(elMessage.error).toHaveBeenCalledWith('加载会话失败')
      expect(session.convLoading.value).toBe(false)
    })

    it('删除当前会话：先确认，再调接口，清空 activeId 并回调', async () => {
      elMessageBox.confirm.mockResolvedValueOnce('confirm')
      conversationApi.remove.mockResolvedValueOnce(undefined)
      conversationApi.page.mockResolvedValueOnce({ page: 1, pageSize: 50, total: 0, records: [] })
      const session = useChatSession()
      session.activeId.value = 'c1'
      const onActiveRemoved = vi.fn()

      await session.onRemoveConversation(conv('c1', '要删的对话'), onActiveRemoved)

      expect(elMessageBox.confirm).toHaveBeenCalledWith(
        '确定删除对话「要删的对话」？',
        '删除对话',
        expect.objectContaining({ type: 'warning' }),
      )
      expect(conversationApi.remove).toHaveBeenCalledWith('c1')
      expect(session.activeId.value).toBe('')
      expect(onActiveRemoved).toHaveBeenCalledTimes(1)
    })

    it('用户取消删除：不调接口、不改状态', async () => {
      elMessageBox.confirm.mockRejectedValueOnce(new Error('cancel'))
      const session = useChatSession()
      session.activeId.value = 'c1'

      await session.onRemoveConversation(conv('c1'))

      expect(conversationApi.remove).not.toHaveBeenCalled()
      expect(session.activeId.value).toBe('c1')
    })

    it('删除失败：提示后端消息，activeId 保持不变', async () => {
      elMessageBox.confirm.mockResolvedValueOnce('confirm')
      conversationApi.remove.mockRejectedValueOnce(new BizError(40401, '会话不存在'))
      const session = useChatSession()
      session.activeId.value = 'c1'

      await session.onRemoveConversation(conv('c1'))

      expect(elMessage.error).toHaveBeenCalledWith('会话不存在')
      expect(session.activeId.value).toBe('c1')
    })

    it('onCreateConversation：标题去空白；空标题按是否带知识库取默认值；创建后回调 id', async () => {
      conversationApi.create.mockResolvedValue(conv('c9', '标题'))
      conversationApi.page.mockResolvedValue({ page: 1, pageSize: 50, total: 0, records: [] })
      const onCreated = vi.fn()
      const session = useChatSession()

      await session.onCreateConversation({ knowledgeBaseId: '', title: '   ' }, onCreated)
      expect(conversationApi.create).toHaveBeenLastCalledWith({
        knowledgeBaseId: undefined,
        title: '与通用顾问的对话',
      })

      await session.onCreateConversation({ knowledgeBaseId: 'kb-1', title: '' }, onCreated)
      expect(conversationApi.create).toHaveBeenLastCalledWith({
        knowledgeBaseId: 'kb-1',
        title: '知识库对话',
      })

      await session.onCreateConversation({ knowledgeBaseId: '', title: '  我的对话  ' })
      expect(conversationApi.create).toHaveBeenLastCalledWith({
        knowledgeBaseId: undefined,
        title: '我的对话',
      })
      expect(session.newVisible.value).toBe(false)
      expect(session.newSaving.value).toBe(false)
      expect(onCreated).toHaveBeenCalledWith('c9')
    })

    it('openNew：默认为求职助手对话命名；知识库列表拉到后不重复请求', async () => {
      knowledgeApi.page.mockResolvedValueOnce({
        page: 1,
        pageSize: 100,
        total: 1,
        records: [{ id: 'kb-1', name: '默认知识库' }],
      })
      const session = useChatSession()

      await session.openNew('', true)
      expect(session.newVisible.value).toBe(true)
      expect(session.newForm.title).toBe('求职助手对话')
      expect(knowledgeApi.page).toHaveBeenCalledTimes(1)

      await session.openNew('kb-1', false)
      expect(session.newForm.knowledgeBaseId).toBe('kb-1')
      expect(knowledgeApi.page).toHaveBeenCalledTimes(1)
    })
  })
})
