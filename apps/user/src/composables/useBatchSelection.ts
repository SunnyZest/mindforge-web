import { ref, type Ref } from 'vue'

import { BizError } from '@mindforge/shared'

/**
 * 列表页「批量管理」状态与动作（职位列表、模拟面试列表共用）。
 *
 * 两边原来的实现逐行重复：进入/退出批量、勾选、全选本页、清空、确认后
 * `Promise.allSettled` 并发删除、删空本页时回退一页并刷新。
 * 差异只有接口、确认文案、成功文案和单位，全部由 options 传入。
 */
export interface BatchSelectionOptions<T extends { id: string }> {
  /** 当前页数据：用于「全选本页」以及判断删除后是否删空了本页 */
  rows: Ref<T[]>
  /** 分页对象（只读写 page）：删空本页且不在第一页时自动回退一页 */
  query: { page: number }
  /** 单条删除接口 */
  remove: (id: string) => Promise<unknown>
  /** 二次确认正文，入参为本次选中的数量 */
  confirmMessage: (count: number) => string
  /** 成功提示，入参为实际删除成功的数量 */
  successMessage: (successCount: number) => string
  /** 删除后刷新列表 */
  reload: () => Promise<unknown> | void
}

export function useBatchSelection<T extends { id: string }>(
  options: BatchSelectionOptions<T>,
) {
  const batchMode = ref(false)
  const selectedIds = ref<string[]>([])
  const batchDeleting = ref(false)

  function toggleBatchMode(): void {
    batchMode.value = !batchMode.value
    if (!batchMode.value) {
      selectedIds.value = []
    }
  }

  function toggleSelect(id: string, checked?: boolean): void {
    const isChecked = checked ?? !selectedIds.value.includes(id)
    if (isChecked) {
      if (!selectedIds.value.includes(id)) {
        selectedIds.value.push(id)
      }
    } else {
      selectedIds.value = selectedIds.value.filter((i) => i !== id)
    }
  }

  function onCardCheck(id: string, val: unknown): void {
    toggleSelect(id, Boolean(val))
  }

  function selectAll(): void {
    selectedIds.value = options.rows.value.map((it) => it.id)
  }

  function clearSelection(): void {
    selectedIds.value = []
  }

  async function onBatchDelete(): Promise<void> {
    if (!selectedIds.value.length) return
    const count = selectedIds.value.length
    try {
      await ElMessageBox.confirm(options.confirmMessage(count), '批量删除确认', {
        type: 'warning',
        confirmButtonText: '删除',
        cancelButtonText: '取消',
      })
    } catch {
      return // 用户取消
    }

    batchDeleting.value = true
    try {
      const ids = [...selectedIds.value]
      const results = await Promise.allSettled(ids.map((id) => options.remove(id)))
      const successCount = results.filter((r) => r.status === 'fulfilled').length
      ElMessage.success(options.successMessage(successCount))
      clearSelection()
      if (options.rows.value.length === count && options.query.page > 1) {
        options.query.page -= 1
      }
      await options.reload()
    } catch (e) {
      ElMessage.error(e instanceof BizError ? e.message : '批量删除失败')
    } finally {
      batchDeleting.value = false
    }
  }

  return {
    batchMode,
    selectedIds,
    batchDeleting,
    toggleBatchMode,
    toggleSelect,
    onCardCheck,
    selectAll,
    clearSelection,
    onBatchDelete,
  }
}
