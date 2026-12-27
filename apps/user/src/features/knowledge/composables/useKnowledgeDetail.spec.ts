import { defineComponent, h } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { BizError, type DocumentVO, type KnowledgeBaseVO } from '@mindforge/shared'

import { elMessage, elMessageBox } from '@/test/helpers'

const { pushMock, routeState, knowledgeApi, documentApi } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  routeState: { params: { id: 'kb-1' } },
  knowledgeApi: {
    detail: vi.fn(),
    stats: vi.fn(),
    documents: vi.fn(),
    uploadDocument: vi.fn(),
  },
  documentApi: {
    detail: vi.fn(),
    retry: vi.fn(),
    remove: vi.fn(),
  },
}))

vi.mock('vue-router', () => ({
  useRoute: () => routeState,
  useRouter: () => ({ push: pushMock }),
}))
vi.mock('@/api/knowledge', () => ({ knowledgeApi, documentApi }))

import { useKnowledgeDetail } from './useKnowledgeDetail'

const KB: KnowledgeBaseVO = {
  id: 'kb-1',
  name: 'Java 面经',
  description: '后端面试资料',
  status: 1,
  isSystem: 0,
  documentCount: 2,
  createdAt: '2026-12-01T10:00:00',
  updatedAt: '2026-12-01T10:00:00',
}

const STATS = {
  documentCount: 2,
  chunkCount: 10,
  completedDocuments: 1,
  failedDocuments: 1,
}

function makeDoc(overrides: Partial<DocumentVO> = {}): DocumentVO {
  return {
    documentId: 'd1',
    knowledgeBaseId: 'kb-1',
    fileName: '面经.pdf',
    fileType: 'PDF',
    fileSize: 1024,
    status: 'COMPLETED',
    parseStatus: 'SUCCESS',
    chunkStatus: 'SUCCESS',
    vectorStatus: 'SUCCESS',
    errorMessage: null,
    pageCount: 3,
    downloadUrl: null,
    createdAt: '2026-12-01T10:00:00',
    ...overrides,
  }
}

function mountDetail() {
  let api!: ReturnType<typeof useKnowledgeDetail>
  const wrapper = mount(
    defineComponent({
      setup() {
        api = useKnowledgeDetail()
        return () => h('div')
      },
    }),
  )
  return { api, wrapper }
}

function fileEvent(files: File[]) {
  return { target: { files, value: 'C:\\fake\\path' } } as unknown as Event
}

describe('useKnowledgeDetail（知识库详情页状态）', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    routeState.params.id = 'kb-1'
    knowledgeApi.detail.mockResolvedValue(KB)
    knowledgeApi.stats.mockResolvedValue(STATS)
    knowledgeApi.documents.mockResolvedValue({
      page: 1,
      pageSize: 10,
      total: 2,
      records: [makeDoc(), makeDoc({ documentId: 'd2', fileName: '二面.pdf' })],
    })
    knowledgeApi.uploadDocument.mockResolvedValue(undefined)
    documentApi.retry.mockResolvedValue(undefined)
    documentApi.remove.mockResolvedValue(undefined)
    documentApi.detail.mockResolvedValue(makeDoc({ downloadUrl: 'https://oss.example.com/a.pdf' }))
  })

  it('挂载并行加载详情 / 统计 / 第一页文档，并写入状态', async () => {
    const { api } = mountDetail()
    await flushPromises()

    expect(knowledgeApi.detail).toHaveBeenCalledWith('kb-1')
    expect(knowledgeApi.stats).toHaveBeenCalledWith('kb-1')
    expect(knowledgeApi.documents).toHaveBeenCalledWith('kb-1', { page: 1, pageSize: 10 })
    expect(api.kb.value).toEqual(KB)
    expect(api.stats.value).toEqual(STATS)
    expect(api.rows.value).toHaveLength(2)
    expect(api.total.value).toBe(2)
    expect(api.loading.value).toBe(false)
    expect(api.empty.value).toBe(false)
  })

  it('加载失败：非静默弹错误并复位 loading；静默刷新失败不打扰用户', async () => {
    knowledgeApi.detail.mockRejectedValueOnce(new BizError(50001, '知识库不存在'))
    const first = mountDetail()
    await flushPromises()
    expect(elMessage.error).toHaveBeenCalledWith('知识库不存在')
    expect(first.api.loading.value).toBe(false)
    first.wrapper.unmount()

    vi.clearAllMocks()
    knowledgeApi.detail.mockRejectedValueOnce(new Error('network'))
    await first.api.load({ silent: true }).catch(() => {})
    expect(elMessage.error).not.toHaveBeenCalled()
  })

  it('空态：加载完成后没有文档才为 true', async () => {
    knowledgeApi.documents.mockResolvedValue({ page: 1, pageSize: 10, total: 0, records: [] })
    const { api } = mountDetail()
    await flushPromises()

    expect(api.rows.value).toEqual([])
    expect(api.empty.value).toBe(true)
  })

  it('有文档处于处理中时自动刷新指示为 active', async () => {
    knowledgeApi.documents.mockResolvedValue({
      page: 1,
      pageSize: 10,
      total: 1,
      records: [makeDoc({ status: 'PARSING', parseStatus: 'PARSING' })],
    })
    const { api, wrapper } = mountDetail()
    await flushPromises()

    expect(api.refreshing.value).toBe(true)
    wrapper.unmount()
  })

  it('上传：空选择 / 0 字节文件被拦下；单文件、批量全成功、批量部分失败分别提示', async () => {
    const { api } = mountDetail()
    await flushPromises()
    vi.clearAllMocks()

    await api.onFileChange(fileEvent([]))
    expect(knowledgeApi.uploadDocument).not.toHaveBeenCalled()

    await api.onFileChange(fileEvent([{ size: 0 } as File]))
    expect(elMessage.warning).toHaveBeenCalledWith('不能上传空文件（0 字节）')

    await api.onFileChange(fileEvent([{ size: 10 } as File]))
    expect(knowledgeApi.uploadDocument).toHaveBeenCalledTimes(1)
    expect(elMessage.success).toHaveBeenCalledWith('已上传，正在后台处理（解析 → 分段 → 建立索引）')
    expect(api.uploading.value).toBe(false)
    expect(knowledgeApi.detail).toHaveBeenCalled()

    vi.clearAllMocks()
    knowledgeApi.uploadDocument.mockResolvedValue(undefined)
    await api.onFileChange(fileEvent([{ size: 1 } as File, { size: 2 } as File]))
    expect(elMessage.success).toHaveBeenCalledWith('已批量上传 2 个文件，正在后台处理')

    vi.clearAllMocks()
    knowledgeApi.uploadDocument
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('too big'))
    await api.onFileChange(fileEvent([{ size: 1 } as File, { size: 2 } as File]))
    expect(elMessage.warning).toHaveBeenCalledWith('批量上传完成：成功 1 个，失败 1 个')

    vi.clearAllMocks()
    knowledgeApi.uploadDocument.mockRejectedValueOnce(new BizError(40001, '格式不支持'))
    await api.onFileChange(fileEvent([{ size: 1 } as File]))
    expect(elMessage.error).toHaveBeenCalledWith('格式不支持')
    expect(api.uploading.value).toBe(false)
  })

  it('批量重试 / 批量删除：未勾选直接返回；确认取消不发请求；成功按实际数量提示并清空选择', async () => {
    const { api } = mountDetail()
    await flushPromises()
    vi.clearAllMocks()

    await api.onBatchRetry()
    await api.onBatchDelete()
    expect(documentApi.retry).not.toHaveBeenCalled()
    expect(elMessageBox.confirm).not.toHaveBeenCalled()

    api.onSelectionChange([makeDoc({ documentId: 'd1' })])
    expect(api.selectedRows.value).toHaveLength(1)

    const clear = vi.fn()
    api.tableRef.value = { clearSelection: clear }
    await api.onBatchRetry()
    expect(documentApi.retry).toHaveBeenCalledWith('d1')
    expect(elMessage.success).toHaveBeenCalledWith('已重新提交 1 篇文档进入流水线处理')
    expect(clear).toHaveBeenCalled()
    expect(api.selectedRows.value).toEqual([])
    expect(api.batchActing.value).toBe(false)

    vi.clearAllMocks()
    api.onSelectionChange([makeDoc({ documentId: 'd1' }), makeDoc({ documentId: 'd2' })])
    api.tableRef.value = { clearSelection: clear }

    elMessageBox.confirm.mockRejectedValueOnce('cancel')
    await api.onBatchDelete()
    expect(documentApi.remove).not.toHaveBeenCalled()

    elMessageBox.confirm.mockResolvedValueOnce('confirm')
    documentApi.remove
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('fail'))
    await api.onBatchDelete()
    expect(elMessageBox.confirm).toHaveBeenLastCalledWith(
      '确定删除选中的 2 篇文档？分段内容和搜索索引也会一起删掉，操作不可恢复。',
      '批量删除确认',
      { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' },
    )
    expect(elMessage.success).toHaveBeenCalledWith('已成功删除 1 篇文档')
    expect(api.batchActing.value).toBe(false)
    expect(api.selectedRows.value).toEqual([])
  })

  it('行内重试：成功提示，失败显示错误；acting 两种情况下都复位', async () => {
    const { api } = mountDetail()
    await flushPromises()
    vi.clearAllMocks()
    const doc = makeDoc()

    await api.onRetry(doc)
    expect(documentApi.retry).toHaveBeenCalledWith('d1')
    expect(elMessage.success).toHaveBeenCalledWith('已重新提交处理')
    expect(api.acting.value).toBeNull()

    documentApi.retry.mockRejectedValueOnce(new BizError(50002, '流水线繁忙'))
    await api.onRetry(doc)
    expect(elMessage.error).toHaveBeenCalledWith('流水线繁忙')
    expect(api.acting.value).toBeNull()
  })

  it('下载：优先用列表已有地址；否则先取详情；无地址给提示；正在操作时忽略', async () => {
    const { api } = mountDetail()
    await flushPromises()
    const open = vi.fn()
    vi.stubGlobal('open', open)

    api.acting.value = 'x'
    await api.onDownload(makeDoc())
    expect(open).not.toHaveBeenCalled()
    api.acting.value = null

    await api.onDownload(makeDoc({ downloadUrl: 'https://oss.example.com/direct.pdf' }))
    expect(documentApi.detail).not.toHaveBeenCalled()
    expect(open).toHaveBeenCalledWith('https://oss.example.com/direct.pdf', '_blank', 'noopener')

    open.mockClear()
    await api.onDownload(makeDoc())
    expect(documentApi.detail).toHaveBeenCalledWith('d1')
    expect(open).toHaveBeenCalledWith('https://oss.example.com/a.pdf', '_blank', 'noopener')

    open.mockClear()
    documentApi.detail.mockResolvedValueOnce(makeDoc({ downloadUrl: null }))
    await api.onDownload(makeDoc())
    expect(elMessage.warning).toHaveBeenCalledWith('这份文档没有可下载的原文件')
    expect(open).not.toHaveBeenCalled()

    documentApi.detail.mockRejectedValueOnce(new Error('network'))
    await api.onDownload(makeDoc())
    expect(elMessage.error).toHaveBeenCalledWith('下载失败，请稍后重试')
    expect(api.acting.value).toBeNull()
    vi.unstubAllGlobals()
  })

  it('单篇删除：取消不删；删本页最后一条且不在第一页时回退页码并刷新', async () => {
    const { api } = mountDetail()
    await flushPromises()
    vi.clearAllMocks()
    const doc = makeDoc()

    elMessageBox.confirm.mockRejectedValueOnce('cancel')
    await api.onRemove(doc)
    expect(documentApi.remove).not.toHaveBeenCalled()

    api.rows.value = [doc]
    api.query.page = 2
    elMessageBox.confirm.mockResolvedValueOnce('confirm')
    await api.onRemove(doc)
    expect(documentApi.remove).toHaveBeenCalledWith('d1')
    expect(elMessage.success).toHaveBeenCalledWith('已删除')
    expect(api.query.page).toBe(1)
    expect(knowledgeApi.detail).toHaveBeenCalled()

    documentApi.remove.mockRejectedValueOnce(new Error('x'))
    elMessageBox.confirm.mockResolvedValueOnce('confirm')
    await api.onRemove(doc)
    expect(elMessage.error).toHaveBeenCalledWith('删除失败')
  })

  it('开始问答 / 返回列表按路由名跳转', async () => {
    const { api } = mountDetail()
    await flushPromises()

    api.startChat()
    expect(pushMock).toHaveBeenCalledWith({ name: 'chat', query: { kb: 'kb-1' } })

    api.goBack()
    expect(pushMock).toHaveBeenLastCalledWith({ name: 'knowledge' })
  })
})
