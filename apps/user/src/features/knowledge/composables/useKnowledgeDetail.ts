import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import {
  BizError,
  type DocumentVO,
  type KnowledgeBaseStatsVO,
  type KnowledgeBaseVO,
} from '@mindforge/shared'

import { documentApi, knowledgeApi } from '@/api/knowledge'
import { useAutoRefresh } from '@/composables/useAutoRefresh'

/** KnowledgeDocumentTable 通过 defineExpose 暴露的能力 */
export interface KnowledgeDocumentTableExpose {
  clearSelection: () => void
}

/**
 * 知识库详情页的全部状态与动作。
 *
 * 页面本身只负责排版：加载详情 / 统计 / 文档列表、处理中自动轮询、上传
 * （单文件 + 多文件批量）、批量重试 / 删除、单篇重试 / 下载 / 删除。
 */
export function useKnowledgeDetail() {
  const route = useRoute()
  const router = useRouter()

  const id = computed(() => String(route.params.id))

  const loading = ref(false)
  const uploading = ref(false)
  const acting = ref<string | null>(null)

  const kb = ref<KnowledgeBaseVO | null>(null)
  const stats = ref<KnowledgeBaseStatsVO | null>(null)
  const rows = ref<DocumentVO[]>([])
  const total = ref(0)
  const query = reactive({ page: 1, pageSize: 10 })

  const dialogVisible = ref(false)
  const fileInput = ref<HTMLInputElement>()

  function fail(e: unknown, fallback: string): void {
    ElMessage.error(e instanceof BizError ? e.message : fallback)
  }

  async function load(options: { silent?: boolean } = {}): Promise<void> {
    const { silent = false } = options
    if (!silent) loading.value = true
    try {
      const [detail, st, docs] = await Promise.all([
        knowledgeApi.detail(id.value),
        knowledgeApi.stats(id.value),
        knowledgeApi.documents(id.value, { page: query.page, pageSize: query.pageSize }),
      ])
      kb.value = detail
      stats.value = st
      rows.value = docs.records
      total.value = docs.total
    } catch (e) {
      if (!silent) fail(e, '加载失败')
    } finally {
      if (!silent) loading.value = false
    }
  }

  /**
   * 有文档还在处理中就自动刷新 —— 「解析 → 分段 → 建立索引」是后端异步跑的，
   * 光靠手动点根本不知道什么时候好。逻辑在 composables/useAutoRefresh.ts。
   */
  const {
    active: refreshing,
    exhausted,
    resume,
  } = useAutoRefresh({
    shouldContinue: () =>
      rows.value.some((d) =>
        ['PENDING', 'PARSING', 'CHUNKING', 'EMBEDDING'].some((s) =>
          [d.parseStatus, d.chunkStatus, d.vectorStatus].includes(s as never),
        ),
      ),
    onRefresh: () => load({ silent: true }),
  })

  // ---------- 上传 ----------
  function pickFile(): void {
    fileInput.value?.click()
  }

  async function onFileChange(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement
    const files = Array.from(input.files || [])
    // ⚠️ 先清空 input.value：不清的话「选同一个文件第二次」不会触发 change，
    //    用户会以为按钮坏了
    input.value = ''
    if (!files.length) return

    const validFiles = files.filter((f) => f.size > 0)
    if (!validFiles.length) {
      ElMessage.warning('不能上传空文件（0 字节）')
      return
    }

    uploading.value = true
    try {
      if (validFiles.length === 1) {
        await knowledgeApi.uploadDocument(id.value, validFiles[0])
        ElMessage.success('已上传，正在后台处理（解析 → 分段 → 建立索引）')
      } else {
        const results = await Promise.allSettled(
          validFiles.map((file) => knowledgeApi.uploadDocument(id.value, file)),
        )
        const successCount = results.filter((r) => r.status === 'fulfilled').length
        const failCount = results.length - successCount
        if (failCount === 0) {
          ElMessage.success(`已批量上传 ${successCount} 个文件，正在后台处理`)
        } else {
          ElMessage.warning(`批量上传完成：成功 ${successCount} 个，失败 ${failCount} 个`)
        }
      }
      await load()
      resume()
    } catch (e) {
      fail(e, '上传失败')
    } finally {
      uploading.value = false
    }
  }

  // ---------- 批量操作 ----------
  const selectedRows = ref<DocumentVO[]>([])
  const tableRef = ref<KnowledgeDocumentTableExpose | null>(null)
  const batchActing = ref(false)

  function onSelectionChange(selection: DocumentVO[]): void {
    selectedRows.value = selection
  }

  function clearSelection(): void {
    tableRef.value?.clearSelection()
    selectedRows.value = []
  }

  async function onBatchRetry(): Promise<void> {
    if (!selectedRows.value.length) return
    batchActing.value = true
    try {
      const results = await Promise.allSettled(
        selectedRows.value.map((d) => documentApi.retry(d.documentId)),
      )
      const successCount = results.filter((r) => r.status === 'fulfilled').length
      ElMessage.success(`已重新提交 ${successCount} 篇文档进入流水线处理`)
      clearSelection()
      await load()
      resume()
    } catch (e) {
      fail(e, '批量重试失败')
    } finally {
      batchActing.value = false
    }
  }

  async function onBatchDelete(): Promise<void> {
    if (!selectedRows.value.length) return
    const count = selectedRows.value.length
    try {
      await ElMessageBox.confirm(
        `确定删除选中的 ${count} 篇文档？分段内容和搜索索引也会一起删掉，操作不可恢复。`,
        '批量删除确认',
        {
          type: 'warning',
          confirmButtonText: '删除',
          cancelButtonText: '取消',
        },
      )
    } catch {
      return
    }

    batchActing.value = true
    try {
      const results = await Promise.allSettled(
        selectedRows.value.map((d) => documentApi.remove(d.documentId)),
      )
      const successCount = results.filter((r) => r.status === 'fulfilled').length
      ElMessage.success(`已成功删除 ${successCount} 篇文档`)
      clearSelection()
      await load()
    } catch (e) {
      fail(e, '批量删除失败')
    } finally {
      batchActing.value = false
    }
  }

  // ---------- 文档操作 ----------
  async function onRetry(d: DocumentVO): Promise<void> {
    acting.value = d.documentId
    try {
      await documentApi.retry(d.documentId)
      ElMessage.success('已重新提交处理')
      await load()
    } catch (e) {
      fail(e, '重试失败')
    } finally {
      acting.value = null
    }
  }

  /**
   * 下载。
   *
   * ⚠️ 必须先用**带 token 的请求**取详情，拿到 `downloadUrl`（OSS 预签名地址），
   *    再让浏览器导航过去 —— 预签名地址自带签名，导航时不需要任何请求头。
   *
   * ⚠️ 不能直接 `window.open('/api/app/documents/{id}/download')`：
   *    那是浏览器直接导航，带不上 `Authorization`，后端一律返回 401，
   *    而且会把 JSON 错误页（还带 traceId）直接甩给用户看。
   *    也不能用 axios 去跟那个 302：OSS bucket 没配 CORS，跨域拿不到文件内容。
   *
   * 详情里没有 `downloadUrl` 只有一种正常情况：网页导入的文档没有文件对象。
   */
  async function onDownload(d: DocumentVO): Promise<void> {
    if (acting.value) return
    acting.value = d.documentId
    try {
      // 列表里的 downloadUrl 恒为 null（后端只在详情签名，避免 N+1），所以先取详情
      const detail = d.downloadUrl ? d : await documentApi.detail(d.documentId)
      const url = detail.downloadUrl
      if (!url) {
        ElMessage.warning('这份文档没有可下载的原文件')
        return
      }
      window.open(url, '_blank', 'noopener')
    } catch (e) {
      fail(e, '下载失败，请稍后重试')
    } finally {
      acting.value = null
    }
  }

  async function onRemove(d: DocumentVO): Promise<void> {
    try {
      await ElMessageBox.confirm(
        `确定删除「${d.fileName}」？分段内容和搜索索引也会一起删掉。`,
        '删除文档',
        {
          type: 'warning',
          confirmButtonText: '删除',
          cancelButtonText: '取消',
        },
      )
    } catch {
      return
    }

    try {
      await documentApi.remove(d.documentId)
      ElMessage.success('已删除')
      if (rows.value.length === 1 && query.page > 1) query.page -= 1
      await load()
    } catch (e) {
      fail(e, '删除失败')
    }
  }

  function startChat(): void {
    void router.push({ name: 'chat', query: { kb: id.value } })
  }

  function goBack(): void {
    void router.push({ name: 'knowledge' })
  }

  const empty = computed(() => !loading.value && rows.value.length === 0)

  onMounted(load)

  return {
    id,
    loading,
    uploading,
    acting,
    kb,
    stats,
    rows,
    total,
    query,
    dialogVisible,
    fileInput,
    refreshing,
    exhausted,
    selectedRows,
    tableRef,
    batchActing,
    empty,
    load,
    pickFile,
    onFileChange,
    clearSelection,
    onSelectionChange,
    onBatchRetry,
    onBatchDelete,
    onRetry,
    onDownload,
    onRemove,
    resume,
    startChat,
    goBack,
  }
}
