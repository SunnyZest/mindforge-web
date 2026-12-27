import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'

import { BizError, type OfferStatus, type OfferVO } from '@mindforge/shared'

import { offerApi } from '@/api/offer'

/** 一次最多勾选多少个 Offer 做对比（与后端校验一致） */
export const OFFER_SELECTION_LIMIT = 5

/** OfferTable 通过 defineExpose 暴露的能力；滚动退回勾选态时用 */
export interface OfferTableExpose {
  toggleRowSelection: (row: OfferVO, selected: boolean) => void
}

/**
 * Offer 对比页的全部状态与动作。
 *
 * 页面只留展示结构，分页加载、5 个对比上限（超限退回勾选）、弹窗开关、
 * 删除/改状态/移动端断点监听都在这里 —— 也方便直接对行为写单测。
 *
 * 纯本地计算的功能：打分是用户自己的事，所以这里没有「AI 一键分析」，
 * 也没有 loading 转圈等待 —— 交互重点在「拖权重滑块 → 排名实时变」。
 */
export function useOffersPage() {
  const query = reactive({
    page: 1,
    pageSize: 20,
    keyword: '',
    status: '' as OfferStatus | '',
  })

  const rows = ref<OfferVO[]>([])
  const total = ref(0)
  const loading = ref(false)

  const selectedIds = ref<string[]>([])
  const selectionLimit = OFFER_SELECTION_LIMIT
  const tableRef = ref<OfferTableExpose | null>(null)

  const formVisible = ref(false)
  const editing = ref<OfferVO | null>(null)

  /** 五维评分详情（表格里不再展示评分列） */
  const detailVisible = ref(false)
  const detailOffer = ref<OfferVO | null>(null)

  /** 手机端用列表替代表格：列再压也会被固定操作列遮住 */
  const isMobile = ref(false)
  const mobileQuery = window.matchMedia('(max-width: 640px)')
  function onMobileChange(e: MediaQueryListEvent): void {
    isMobile.value = e.matches
  }

  const selectedCount = computed(() => selectedIds.value.length)
  const canCompare = computed(() => selectedCount.value >= 2)
  /** 有筛选条件时，“空”是筛选结果为空，不是新用户，不该显示示例引导 */
  const hasFilter = computed(() => query.keyword.trim() !== '' || query.status !== '')

  function fail(e: unknown, fallback: string): void {
    ElMessage.error(e instanceof BizError ? e.message : fallback)
  }

  async function load(): Promise<void> {
    loading.value = true
    try {
      const data = await offerApi.page({
        page: query.page,
        pageSize: query.pageSize,
        keyword: query.keyword.trim() || undefined,
        status: query.status || undefined,
      })
      rows.value = data.records
      total.value = data.total
    } catch (e) {
      fail(e, '加载失败')
    } finally {
      loading.value = false
    }
  }

  function search(): void {
    query.page = 1
    load()
  }

  function onPageChange(page: number): void {
    query.page = page
    load()
  }

  /**
   * 多选变化。
   *
   * 后端一次最多对比 5 个。超出时拦下**并把这次勾的复选框退回未选中** ——
   * 只弹提示不改勾选态的话，用户看到的是「明明勾上了、对比却少一个」，
   * 反而更像 bug；静默丢弃同理。
   */
  function onSelectionChange(rows_: OfferVO[]): void {
    if (rows_.length > selectionLimit) {
      ElMessage.warning(`一次最多对比 ${selectionLimit} 个 Offer，请先取消一些`)
      // 最后勾的那个就是超限的那个，把它退回未选中
      const overflow = rows_[rows_.length - 1]
      if (overflow) tableRef.value?.toggleRowSelection(overflow, false)
      return
    }
    selectedIds.value = rows_.map((r) => r.id)
  }

  /** 手机列表的勾选逻辑：与表格共用 selectedIds 和 5 个上限 */
  function toggleMobileSelect(row: OfferVO): void {
    if (selectedIds.value.includes(row.id)) {
      selectedIds.value = selectedIds.value.filter((id) => id !== row.id)
      return
    }
    if (selectedIds.value.length >= selectionLimit) {
      ElMessage.warning(`一次最多对比 ${selectionLimit} 个 Offer，请先取消一些`)
      return
    }
    selectedIds.value = [...selectedIds.value, row.id]
  }

  function openCreate(): void {
    editing.value = null
    formVisible.value = true
  }

  function openEdit(row: OfferVO): void {
    editing.value = row
    formVisible.value = true
  }

  function openDetail(row: OfferVO): void {
    detailOffer.value = row
    detailVisible.value = true
  }

  function openEditFromDetail(): void {
    const row = detailOffer.value
    if (!row) return
    detailVisible.value = false
    openEdit(row)
  }

  async function removeFromDetail(): Promise<void> {
    const row = detailOffer.value
    if (!row) return
    if (await remove(row)) detailVisible.value = false
  }

  async function setStatus(row: OfferVO, status: OfferStatus): Promise<void> {
    try {
      await offerApi.updateStatus(row.id, { status })
      ElMessage.success('已更新')
      load()
    } catch (e) {
      fail(e, '更新失败')
    }
  }

  /** 删除是破坏性且不可恢复的操作 —— 按约定必须二次确认 */
  async function remove(row: OfferVO): Promise<boolean> {
    try {
      await ElMessageBox.confirm(
        `确定删除「${row.companyName}」的 Offer 吗？删除后不可恢复。`,
        '删除确认',
        {
          type: 'warning',
          confirmButtonText: '删除',
          cancelButtonText: '取消',
        },
      )
    } catch {
      return false
    }
    try {
      await offerApi.remove(row.id)
      ElMessage.success('已删除')
      if (selectedIds.value.includes(row.id)) {
        selectedIds.value = selectedIds.value.filter((id) => id !== row.id)
      }
      load()
      return true
    } catch (e) {
      fail(e, '删除失败')
      return false
    }
  }

  function onSaved(): void {
    load()
  }

  onMounted(() => {
    isMobile.value = mobileQuery.matches
    mobileQuery.addEventListener('change', onMobileChange)
    void load()
  })

  onUnmounted(() => {
    mobileQuery.removeEventListener('change', onMobileChange)
  })

  return {
    query,
    rows,
    total,
    loading,
    selectedIds,
    selectionLimit,
    tableRef,
    formVisible,
    editing,
    detailVisible,
    detailOffer,
    isMobile,
    selectedCount,
    canCompare,
    hasFilter,
    load,
    search,
    onPageChange,
    onSelectionChange,
    toggleMobileSelect,
    openCreate,
    openEdit,
    openDetail,
    openEditFromDetail,
    removeFromDetail,
    setStatus,
    remove,
    onSaved,
  }
}
