import ElementPlus, { ElSelect } from 'element-plus'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { KnowledgeBaseVO, RagSearchResultVO } from '@mindforge/shared'

import { vReveal } from '@/directives/reveal'

import KnowledgeSearchView from './KnowledgeSearchView.vue'

/**
 * 知识库搜索页：筛选条件变化要自动重搜。
 *
 * 线上体验反馈：搜完结果后切换知识库 / 返回条数，必须再点一次「搜索」才生效。
 * 这里钉住：
 *   1. 切换知识库 / 返回条数 / 智能排序会自动重发请求；
 *   2. 还没搜索过时切换筛选不触发（没有结果可刷新）；
 *   3. 连续切换时只认最后一次响应，旧响应晚到也不能覆盖新结果。
 */

const { ragApi, knowledgeApi, routeState } = vi.hoisted(() => ({
  ragApi: { search: vi.fn() },
  knowledgeApi: { page: vi.fn() },
  routeState: {
    name: 'knowledge-search',
    query: { q: 'C++' } as Record<string, string | undefined>,
  },
}))

vi.mock('vue-router', () => ({ useRoute: () => routeState }))
vi.mock('@/api/chat', () => ({ ragApi }))
vi.mock('@/api/knowledge', () => ({ knowledgeApi }))

const KB_A: KnowledgeBaseVO = {
  id: 'kb-a',
  name: '知识库 A',
  description: null,
  status: 1,
  isSystem: 0,
  documentCount: 3,
  createdAt: null,
  updatedAt: null,
}

function emptyResult(): RagSearchResultVO {
  return { results: [], reranked: false, searchedKbCount: 1 }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((res) => {
    resolve = res
  })
  return { promise, resolve }
}

function mountView() {
  return mount(KnowledgeSearchView, {
    global: {
      plugins: [ElementPlus],
      directives: { reveal: vReveal },
    },
  })
}

describe('KnowledgeSearchView（知识库搜索页）', () => {
  beforeEach(() => {
    ragApi.search.mockReset()
    knowledgeApi.page.mockReset()
    knowledgeApi.page.mockResolvedValue({ page: 1, pageSize: 100, total: 1, records: [KB_A] })
    ragApi.search.mockResolvedValue(emptyResult())
    routeState.query = { q: 'C++' }
  })

  it('切换知识库 / 返回条数 / 智能排序时自动重搜', async () => {
    const wrapper = mountView()
    await flushPromises()
    expect(ragApi.search).toHaveBeenCalledTimes(1)
    expect(ragApi.search.mock.calls[0][0]).toMatchObject({ query: 'C++', topK: 8 })

    const selects = wrapper.findAllComponents(ElSelect)
    await selects[0].vm.$emit('update:modelValue', 'kb-a')
    await flushPromises()
    expect(ragApi.search).toHaveBeenCalledTimes(2)
    expect(ragApi.search.mock.calls[1][0]).toMatchObject({ knowledgeBaseId: 'kb-a' })

    await selects[1].vm.$emit('update:modelValue', 15)
    await flushPromises()
    expect(ragApi.search).toHaveBeenCalledTimes(3)
    expect(ragApi.search.mock.calls[2][0]).toMatchObject({ topK: 15 })

    const checkbox = wrapper.findComponent({ name: 'ElCheckbox' })
    await checkbox.vm.$emit('update:modelValue', true)
    await flushPromises()
    expect(ragApi.search).toHaveBeenCalledTimes(4)
    expect(ragApi.search.mock.calls[3][0]).toMatchObject({ enableRerank: true })

    wrapper.unmount()
  })

  it('还没搜索过时切换筛选不会触发搜索', async () => {
    routeState.query = {}
    const wrapper = mountView()
    await flushPromises()
    expect(ragApi.search).not.toHaveBeenCalled()

    const selects = wrapper.findAllComponents(ElSelect)
    await selects[0].vm.$emit('update:modelValue', 'kb-a')
    await flushPromises()
    expect(ragApi.search).not.toHaveBeenCalled()

    wrapper.unmount()
  })

  it('连续切换时只认最后一次响应', async () => {
    // 首次搜索先正常完成（searched = true），再模拟连续切换筛选
    const wrapper = mountView()
    await flushPromises()
    expect(ragApi.search).toHaveBeenCalledTimes(1)

    const first = deferred<RagSearchResultVO>()
    const second = deferred<RagSearchResultVO>()
    ragApi.search.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)

    const selects = wrapper.findAllComponents(ElSelect)
    // 第一次切换：文档还没返回，请求挂在 first 上
    await selects[0].vm.$emit('update:modelValue', 'kb-a')
    await flushPromises()
    expect(ragApi.search).toHaveBeenCalledTimes(2)

    // 第二次切换：请求挂在 second 上
    await selects[1].vm.$emit('update:modelValue', 15)
    await flushPromises()
    expect(ragApi.search).toHaveBeenCalledTimes(3)

    // 第二次（最新的）先回来，第一次的旧响应后回来 —— 旧响应必须被丢弃
    second.resolve({
      results: [
        {
          documentId: 'd-new',
          documentName: '新结果',
          knowledgeBaseId: 'kb-a',
          knowledgeBaseName: '知识库 A',
          fromSystemKb: false,
          chunkId: 'c-new',
          chunkIndex: 0,
          pageNo: 0,
          content: '最新命中的内容',
          score: 0.9,
        },
      ],
      reranked: false,
      searchedKbCount: 1,
    })
    await flushPromises()

    first.resolve({
      results: [
        {
          documentId: 'd-old',
          documentName: '旧结果',
          knowledgeBaseId: null,
          knowledgeBaseName: null,
          fromSystemKb: false,
          chunkId: 'c-old',
          chunkIndex: 0,
          pageNo: 0,
          content: '过期命中的内容',
          score: 0.5,
        },
      ],
      reranked: false,
      searchedKbCount: 1,
    })
    await flushPromises()

    expect(wrapper.text()).toContain('最新命中的内容')
    expect(wrapper.text()).not.toContain('过期命中的内容')

    wrapper.unmount()
  })
})
