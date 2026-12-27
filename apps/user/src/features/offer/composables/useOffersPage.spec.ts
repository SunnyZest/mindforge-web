import { defineComponent, h } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { BizError, type OfferVO } from '@mindforge/shared'

import { elMessage, elMessageBox } from '@/test/helpers'

const { offerApi } = vi.hoisted(() => ({
  offerApi: {
    page: vi.fn(),
    updateStatus: vi.fn(),
    remove: vi.fn(),
  },
}))

vi.mock('@/api/offer', () => ({ offerApi }))

import { useOffersPage } from './useOffersPage'

function makeOffer(overrides: Partial<OfferVO> = {}): OfferVO {
  return {
    id: 'o1',
    jobId: null,
    companyName: '字节跳动',
    positionName: 'Java 后端',
    salaryAnnual: 30,
    salaryScore: 8,
    techScore: 7,
    brandScore: 9,
    wlbScore: 5,
    commuteScore: 6,
    dimensionNotes: null,
    status: 'PENDING',
    createdAt: '2026-12-01T10:00:00',
    updatedAt: '2026-12-01T10:00:00',
    ...overrides,
  }
}

interface MediaListener {
  (event: MediaQueryListEvent): void
}

function stubMatchMedia(matches = false) {
  const listeners: MediaListener[] = []
  const mql = {
    matches,
    addEventListener: vi.fn((_type: string, cb: MediaListener) => listeners.push(cb)),
    removeEventListener: vi.fn(),
  }
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn(() => mql),
  })
  return {
    mql,
    fire(next: boolean) {
      mql.matches = next
      for (const cb of listeners) cb({ matches: next } as MediaQueryListEvent)
    },
  }
}

function mountPage() {
  let api!: ReturnType<typeof useOffersPage>
  const wrapper = mount(
    defineComponent({
      setup() {
        api = useOffersPage()
        return () => h('div')
      },
    }),
  )
  return { api, wrapper }
}

describe('useOffersPage（Offer 对比页状态）', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    stubMatchMedia(false)
    offerApi.page.mockResolvedValue({ page: 1, pageSize: 20, total: 1, records: [makeOffer()] })
    offerApi.updateStatus.mockResolvedValue(undefined)
    offerApi.remove.mockResolvedValue(undefined)
  })

  it('挂载即加载第一页；移动端状态取 matchMedia，切后台断点联动并在卸载时移除监听', async () => {
    const media = stubMatchMedia(true)
    const { api, wrapper } = mountPage()
    await flushPromises()

    expect(offerApi.page).toHaveBeenCalledWith({
      page: 1,
      pageSize: 20,
      keyword: undefined,
      status: undefined,
    })
    expect(api.rows.value).toHaveLength(1)
    expect(api.total.value).toBe(1)
    expect(api.loading.value).toBe(false)
    expect(api.isMobile.value).toBe(true)

    media.fire(false)
    expect(api.isMobile.value).toBe(false)

    wrapper.unmount()
    expect(media.mql.removeEventListener).toHaveBeenCalledWith('change', expect.any(Function))
  })

  it('加载失败：BizError 显示后端文案，普通错误显示默认文案，loading 复位', async () => {
    offerApi.page.mockRejectedValueOnce(new BizError(50001, '列表服务暂不可用'))
    const first = mountPage()
    await flushPromises()
    expect(elMessage.error).toHaveBeenCalledWith('列表服务暂不可用')
    expect(first.api.loading.value).toBe(false)
    first.wrapper.unmount()

    offerApi.page.mockRejectedValueOnce(new Error('boom'))
    mountPage()
    await flushPromises()
    expect(elMessage.error).toHaveBeenLastCalledWith('加载失败')
  })

  it('search 回到第一页并带上裁剪后的筛选条件；翻页更新页码', async () => {
    const { api } = mountPage()
    await flushPromises()
    vi.clearAllMocks()

    api.query.keyword = '  字节 '
    api.query.page = 3
    api.search()
    await flushPromises()
    expect(offerApi.page).toHaveBeenLastCalledWith({
      page: 1,
      pageSize: 20,
      keyword: '字节',
      status: undefined,
    })

    api.query.status = 'ACCEPTED'
    api.onPageChange(2)
    await flushPromises()
    expect(api.query.page).toBe(2)
    expect(offerApi.page).toHaveBeenLastCalledWith({
      page: 2,
      pageSize: 20,
      keyword: '字节',
      status: 'ACCEPTED',
    })
  })

  it('hasFilter：关键词空白不算筛选，关键词或状态有值才算', () => {
    const { api } = mountPage()

    api.query.keyword = '   '
    expect(api.hasFilter.value).toBe(false)
    api.query.keyword = ' 字节'
    expect(api.hasFilter.value).toBe(true)

    api.query.keyword = ''
    api.query.status = 'PENDING'
    expect(api.hasFilter.value).toBe(true)
  })

  it('表格多选：不超过 5 个同步 id，超过时提示并把最后一个退回未选中', async () => {
    const { api } = mountPage()
    await flushPromises()

    api.onSelectionChange([makeOffer({ id: 'a' }), makeOffer({ id: 'b' })])
    expect(api.selectedIds.value).toEqual(['a', 'b'])
    expect(api.selectedCount.value).toBe(2)
    expect(api.canCompare.value).toBe(true)

    api.onSelectionChange([makeOffer({ id: 'a' })])
    expect(api.selectedIds.value).toEqual(['a'])
    expect(api.canCompare.value).toBe(false)

    const toggle = vi.fn()
    api.tableRef.value = { toggleRowSelection: toggle }
    const six = ['1', '2', '3', '4', '5', '6'].map((id) => makeOffer({ id }))
    api.onSelectionChange(six)

    expect(elMessage.warning).toHaveBeenCalledWith('一次最多对比 5 个 Offer，请先取消一些')
    expect(toggle).toHaveBeenCalledWith(six[5], false)
    expect(api.selectedIds.value).toEqual(['a'])
  })

  it('手机端勾选：点击切换；满 5 个后再勾新的给提示', () => {
    const { api } = mountPage()
    api.selectedIds.value = ['1', '2', '3', '4', '5']

    api.toggleMobileSelect(makeOffer({ id: '6' }))
    expect(elMessage.warning).toHaveBeenCalledWith('一次最多对比 5 个 Offer，请先取消一些')
    expect(api.selectedIds.value).toEqual(['1', '2', '3', '4', '5'])

    api.toggleMobileSelect(makeOffer({ id: '3' }))
    expect(api.selectedIds.value).toEqual(['1', '2', '4', '5'])

    api.toggleMobileSelect(makeOffer({ id: '6' }))
    expect(api.selectedIds.value).toEqual(['1', '2', '4', '5', '6'])
  })

  it('新建 / 编辑 / 详情弹窗状态互斥切换；从详情点编辑会先关详情', async () => {
    const { api } = mountPage()
    await flushPromises()
    const row = makeOffer()

    api.openCreate()
    expect(api.editing.value).toBeNull()
    expect(api.formVisible.value).toBe(true)

    api.openEdit(row)
    expect(api.editing.value).toEqual(row)
    expect(api.formVisible.value).toBe(true)

    api.openDetail(row)
    expect(api.detailOffer.value).toEqual(row)
    expect(api.detailVisible.value).toBe(true)

    api.detailOffer.value = null
    api.openEditFromDetail()
    expect(api.detailVisible.value).toBe(true)

    api.detailOffer.value = row
    api.openEditFromDetail()
    expect(api.detailVisible.value).toBe(false)
    expect(api.editing.value).toEqual(row)
    expect(api.formVisible.value).toBe(true)

    vi.clearAllMocks()
    api.onSaved()
    await flushPromises()
    expect(offerApi.page).toHaveBeenCalledTimes(1)
  })

  it('setStatus：成功提示并刷新，失败提示错误', async () => {
    const { api } = mountPage()
    await flushPromises()
    vi.clearAllMocks()
    const row = makeOffer()

    await api.setStatus(row, 'ACCEPTED')
    expect(offerApi.updateStatus).toHaveBeenCalledWith('o1', { status: 'ACCEPTED' })
    expect(elMessage.success).toHaveBeenCalledWith('已更新')
    expect(offerApi.page).toHaveBeenCalledTimes(1)

    offerApi.updateStatus.mockRejectedValueOnce(new BizError(40001, '状态不允许'))
    await api.setStatus(row, 'DECLINED')
    expect(elMessage.error).toHaveBeenCalledWith('状态不允许')
  })

  it('remove：确认框取消返回 false 且不调接口；成功后清掉选中并刷新', async () => {
    const { api } = mountPage()
    await flushPromises()
    vi.clearAllMocks()
    const row = makeOffer()
    api.selectedIds.value = ['o1', 'o2']

    elMessageBox.confirm.mockRejectedValueOnce('cancel')
    await expect(api.remove(row)).resolves.toBe(false)
    expect(offerApi.remove).not.toHaveBeenCalled()

    elMessageBox.confirm.mockResolvedValueOnce('confirm')
    await expect(api.remove(row)).resolves.toBe(true)
    expect(offerApi.remove).toHaveBeenCalledWith('o1')
    expect(elMessage.success).toHaveBeenCalledWith('已删除')
    expect(api.selectedIds.value).toEqual(['o2'])
    expect(offerApi.page).toHaveBeenCalledTimes(1)

    elMessageBox.confirm.mockResolvedValueOnce('confirm')
    offerApi.remove.mockRejectedValueOnce(new Error('db down'))
    await expect(api.remove(row)).resolves.toBe(false)
    expect(elMessage.error).toHaveBeenCalledWith('删除失败')
  })

  it('removeFromDetail：没有详情直接返回；删除成功才关详情，取消则保持打开', async () => {
    const { api } = mountPage()
    await flushPromises()
    const row = makeOffer()
    api.detailOffer.value = null
    await api.removeFromDetail()
    expect(elMessageBox.confirm).not.toHaveBeenCalled()

    api.detailOffer.value = row
    api.detailVisible.value = true
    elMessageBox.confirm.mockRejectedValueOnce('cancel')
    await api.removeFromDetail()
    expect(api.detailVisible.value).toBe(true)

    elMessageBox.confirm.mockResolvedValueOnce('confirm')
    await api.removeFromDetail()
    expect(api.detailVisible.value).toBe(false)
  })
})
