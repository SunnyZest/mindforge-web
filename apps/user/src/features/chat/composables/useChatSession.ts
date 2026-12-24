import { computed, reactive, ref } from 'vue'

import { BizError, type ConversationVO, type KnowledgeBaseVO } from '@mindforge/shared'

import { conversationApi } from '@/api/chat'
import { knowledgeApi } from '@/api/knowledge'

function fail(e: unknown, fallback: string): void {
  ElMessage.error(e instanceof BizError ? e.message : fallback)
}

export function useChatSession() {
  const convLoading = ref(false)
  const conversations = ref<ConversationVO[]>([])
  const activeId = ref('')
  const activeConv = computed(() => conversations.value.find((c) => c.conversationId === activeId.value))

  const newVisible = ref(false)
  const newSaving = ref(false)
  const kbs = ref<KnowledgeBaseVO[]>([])
  const newForm = reactive({ knowledgeBaseId: '', title: '' })

  async function loadConversations(): Promise<void> {
    convLoading.value = true
    try {
      const data = await conversationApi.page({ page: 1, pageSize: 50 })
      conversations.value = data.records
    } catch (e) {
      fail(e, '加载会话失败')
    } finally {
      convLoading.value = false
    }
  }

  async function onRemoveConversation(
    c: ConversationVO,
    onActiveRemoved?: () => void,
  ): Promise<void> {
    try {
      await ElMessageBox.confirm(`确定删除对话「${c.title}」？`, '删除对话', {
        type: 'warning',
        confirmButtonText: '删除',
        cancelButtonText: '取消',
      })
    } catch {
      return
    }

    try {
      await conversationApi.remove(c.conversationId)
      if (activeId.value === c.conversationId) {
        activeId.value = ''
        onActiveRemoved?.()
      }
      await loadConversations()
    } catch (e) {
      fail(e, '删除失败')
    }
  }

  async function openNew(presetKb = '', isAgent = false): Promise<void> {
    newForm.knowledgeBaseId = presetKb
    newForm.title = presetKb ? '' : isAgent ? '求职助手对话' : '与通用顾问的对话'
    newVisible.value = true

    if (!kbs.value.length) {
      try {
        const data = await knowledgeApi.page({ page: 1, pageSize: 100 })
        kbs.value = data.records
      } catch {
        kbs.value = []
      }
    }
  }

  async function onCreateConversation(
    formData?: { knowledgeBaseId: string; title: string },
    onCreated?: (id: string) => void,
  ): Promise<void> {
    const kbId = formData?.knowledgeBaseId ?? newForm.knowledgeBaseId
    const rawTitle = formData?.title ?? newForm.title
    const title = rawTitle.trim() || (kbId ? '知识库对话' : '与通用顾问的对话')

    newSaving.value = true
    try {
      const c = await conversationApi.create({
        knowledgeBaseId: kbId || undefined,
        title,
      })
      newVisible.value = false
      await loadConversations()
      onCreated?.(c.conversationId)
    } catch (e) {
      fail(e, '创建失败')
    } finally {
      newSaving.value = false
    }
  }

  /**
   * 零门槛开聊：首次发送时静默建会话，不再让新用户先过「新建对话」弹窗。
   * 标题取首句前 24 个字符；失败返回空串（错误已提示），调用方据此中止发送。
   */
  async function quickCreate(firstMessage: string): Promise<string> {
    const clean = firstMessage.replace(/\s+/g, ' ').trim()
    const title = clean ? (clean.length > 24 ? `${clean.slice(0, 24)}…` : clean) : '新对话'
    try {
      const c = await conversationApi.create({ title })
      await loadConversations()
      activeId.value = c.conversationId
      return c.conversationId
    } catch (e) {
      fail(e, '创建对话失败，请重试')
      return ''
    }
  }

  return {
    convLoading,
    conversations,
    activeId,
    activeConv,
    newVisible,
    newSaving,
    kbs,
    newForm,
    loadConversations,
    onRemoveConversation,
    openNew,
    onCreateConversation,
    quickCreate,
  }
}
