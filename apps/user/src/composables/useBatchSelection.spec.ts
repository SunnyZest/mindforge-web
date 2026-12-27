import { ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { BizError } from '@mindforge/shared'
import { elMessage, elMessageBox } from '@/test/helpers'

import { useBatchSelection } from './useBatchSelection'

/**
 * 列表页批量管理（职位列表 / 模拟面试列表共用）：
 *   - 进入 / 退出批量时清空已选；
 *   - 勾选、反选、全选本页、清空；
 *   - 确认框取消不发请求；并发删除按实际成功数提示；删空本页回退一页。
 */
const ROWS = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]

function setup(overrides: Partial<Parameters<typeof useBatchSelection<{ id: string }>>[0]> = {}) {
  const rows = ref(ROWS.map((r) => ({ ...r })))
  const query = { page: 1 }
  const remove = vi.fn<(id: string) => Promise<unknown>>().mockResolvedValue(undefined)
  const reload = vi.fn().mockResolvedValue(undefined)
  const api = useBatchSelection({
    rows,
    query,
    remove,
    confirmMessage: (count) => `确认删除 ${count} 个`,
    successMessage: (count) => `已删除 ${count} 个`,
    reload,
    ...overrides,
  })
  return { api, rows, query, remove, reload }
}

describe('useBatchSelection', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('初始不在批量模式、无选中；退出批量时清空已选', () => {
    const { api } = setup()

    expect(api.batchMode.value).toBe(false)
    expect(api.selectedIds.value).toEqual([])

    api.toggleBatchMode()
    expect(api.batchMode.value).toBe(true)
    api.toggleSelect('a')
    api.toggleBatchMode()
    expect(api.batchMode.value).toBe(false)
    expect(api.selectedIds.value).toEqual([])
  })

  it('toggleSelect / onCardCheck：不传 checked 时按当前状态取反，显式传值时以传值为准', () => {
    const { api } = setup()

    api.toggleSelect('a')
    expect(api.selectedIds.value).toEqual(['a'])
    // 再点一次同一项是取消勾选（与勾选框行为一致）
    api.toggleSelect('a')
    expect(api.selectedIds.value).toEqual([])

    api.toggleSelect('b', true)
    api.toggleSelect('b', true)
    expect(api.selectedIds.value).toEqual(['b'])
    api.toggleSelect('b', false)
    expect(api.selectedIds.value).toEqual([])

    api.onCardCheck('c', true)
    api.onCardCheck('b', true)
    api.onCardCheck('b', false)
    expect(api.selectedIds.value).toEqual(['c'])
  })

  it('selectAll 全选当前页，clearSelection 清空', () => {
    const { api } = setup()

    api.selectAll()
    expect(api.selectedIds.value).toEqual(['a', 'b', 'c'])
    api.clearSelection()
    expect(api.selectedIds.value).toEqual([])
  })

  it('未勾选任何项时直接返回：不弹确认框也不发请求', async () => {
    const { api, remove, reload } = setup()

    await api.onBatchDelete()

    expect(elMessageBox.confirm).not.toHaveBeenCalled()
    expect(remove).not.toHaveBeenCalled()
    expect(reload).not.toHaveBeenCalled()
  })

  it('确认框取消：不发删除请求、不提示成功、不改勾选', async () => {
    const { api, remove, reload } = setup()
    elMessageBox.confirm.mockRejectedValueOnce('cancel')
    api.toggleSelect('a')

    await api.onBatchDelete()

    expect(elMessageBox.confirm).toHaveBeenCalledWith('确认删除 1 个', '批量删除确认', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    })
    expect(remove).not.toHaveBeenCalled()
    expect(elMessage.success).not.toHaveBeenCalled()
    expect(api.batchDeleting.value).toBe(false)
    expect(api.selectedIds.value).toEqual(['a'])
    expect(reload).not.toHaveBeenCalled()
  })

  it('确认后并发删除选中的项；清空勾选、提示成功数并刷新', async () => {
    const { api, remove, reload } = setup()
    elMessageBox.confirm.mockResolvedValueOnce('confirm')
    api.toggleSelect('a')
    api.toggleSelect('c')

    await api.onBatchDelete()

    expect(remove.mock.calls.map((c) => c[0])).toEqual(['a', 'c'])
    expect(elMessage.success).toHaveBeenCalledWith('已删除 2 个')
    expect(api.selectedIds.value).toEqual([])
    expect(api.batchDeleting.value).toBe(false)
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('部分删除失败：按实际成功数量提示，并继续刷新', async () => {
    const { api, remove, reload } = setup()
    elMessageBox.confirm.mockResolvedValueOnce('confirm')
    remove.mockRejectedValueOnce(new Error('network'))
    api.selectAll()

    await api.onBatchDelete()

    expect(remove).toHaveBeenCalledTimes(3)
    expect(elMessage.success).toHaveBeenCalledWith('已删除 2 个')
    expect(elMessage.error).not.toHaveBeenCalled()
    expect(api.selectedIds.value).toEqual([])
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('删空本页且不在第一页：页码回退一页后再刷新', async () => {
    const { api, query, reload } = setup()
    elMessageBox.confirm.mockResolvedValueOnce('confirm')
    query.page = 3
    api.selectAll()

    await api.onBatchDelete()

    expect(query.page).toBe(2)
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('只删了本页一部分，或删空第一页：页码不动', async () => {
    const { api, query } = setup()
    elMessageBox.confirm.mockResolvedValue('confirm')
    query.page = 3
    api.toggleSelect('a')

    await api.onBatchDelete()
    expect(query.page).toBe(3)

    query.page = 1
    api.selectAll()
    await api.onBatchDelete()
    expect(query.page).toBe(1)
  })

  it('刷新抛 BizError：提示后端文案；非 BizError 用默认文案；loading 一定复位', async () => {
    const { api, reload } = setup()
    elMessageBox.confirm.mockResolvedValue('confirm')
    reload.mockRejectedValueOnce(new BizError(50001, '列表刷新失败'))
    api.toggleSelect('a')

    await api.onBatchDelete()

    expect(elMessage.error).toHaveBeenCalledWith('列表刷新失败')
    expect(api.batchDeleting.value).toBe(false)

    reload.mockRejectedValueOnce(new Error('boom'))
    api.toggleSelect('b')
    await api.onBatchDelete()

    expect(elMessage.error).toHaveBeenLastCalledWith('批量删除失败')
    expect(api.batchDeleting.value).toBe(false)
  })
})
