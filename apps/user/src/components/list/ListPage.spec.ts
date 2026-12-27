import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { describe, expect, it } from 'vitest'

import ListPage from './ListPage.vue'

/** 只保留分页组件对外契约的桩，避免为了断言 props/事件把整个 Element Plus 拉进单测 */
const ElPaginationStub = defineComponent({
  name: 'ElPagination',
  props: {
    currentPage: { type: Number, default: 1 },
    pageSize: { type: Number, default: 10 },
    total: { type: Number, default: 0 },
    pageSizes: { type: Array, default: () => [] },
    layout: { type: String, default: '' },
  },
  emits: ['update:current-page', 'update:page-size', 'change'],
  setup() {
    return () => h('div', { class: 'pager-stub' })
  },
})

/**
 * 列表页外壳：标题区 / 操作插槽 / 分页显隐与事件转发。
 * 行为对齐重构前的四份手写骨架（简历 / 职位 / 面试 / 知识库）。
 */
function mountPage(
  props: Record<string, unknown> = {},
  slots: Record<string, string> = {},
) {
  return mount(ListPage, {
    props: {
      title: '我的简历',
      subtitle: '管理和优化你的求职简历',
      total: 30,
      page: 1,
      pageSize: 12,
      ...props,
    },
    slots: { default: '<div class="list-body">内容</div>', ...slots },
    global: { components: { ElPagination: ElPaginationStub }, directives: { reveal: {} } },
  })
}

describe('ListPage', () => {
  it('渲染标题、副标题、内容插槽；没有操作插槽时不渲染操作容器', () => {
    const wrapper = mountPage()

    expect(wrapper.find('.mf-list-page').exists()).toBe(true)
    expect(wrapper.find('.mf-page-title').text()).toBe('我的简历')
    expect(wrapper.find('.mf-page-sub').text()).toBe('管理和优化你的求职简历')
    expect(wrapper.find('.list-body').text()).toBe('内容')
    expect(wrapper.find('.mf-page-actions').exists()).toBe(false)
  })

  it('不传副标题时不渲染副标题段落；传了操作插槽才出现操作区', () => {
    const wrapper = mountPage(
      { subtitle: '' },
      { actions: '<button class="head-action">上传简历</button>' },
    )

    expect(wrapper.find('.mf-page-sub').exists()).toBe(false)
    expect(wrapper.find('.mf-page-actions .head-action').text()).toBe('上传简历')
  })

  it('total 超过 pageSize 时显示分页，默认每页档位 [12, 24, 48]', () => {
    const wrapper = mountPage()
    const pager = wrapper.findComponent(ElPaginationStub)

    expect(pager.exists()).toBe(true)
    expect(pager.props()).toMatchObject({
      currentPage: 1,
      pageSize: 12,
      total: 30,
      pageSizes: [12, 24, 48],
      layout: 'total, sizes, prev, pager, next',
    })
  })

  it('total 不超过 pageSize 时不显示分页；可自定义 pageSizes', () => {
    const hidden = mountPage({ total: 12, pageSize: 12 })
    expect(hidden.findComponent(ElPaginationStub).exists()).toBe(false)

    const custom = mountPage({ total: 100, pageSize: 20, pageSizes: [20, 40] })
    expect(custom.findComponent(ElPaginationStub).props('pageSizes')).toEqual([20, 40])
  })

  it('pager=false 时不渲染分页（看板 / 日历 / 错题本等非列表视图）', () => {
    const wrapper = mountPage({ pager: false, total: 999 })

    expect(wrapper.findComponent(ElPaginationStub).exists()).toBe(false)
  })

  it('分页更新与变更事件原样转发给父组件', async () => {
    const wrapper = mountPage()
    const pager = wrapper.findComponent(ElPaginationStub)

    pager.vm.$emit('update:current-page', 2)
    pager.vm.$emit('update:page-size', 24)
    pager.vm.$emit('change')
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('update:page')).toEqual([[2]])
    expect(wrapper.emitted('update:pageSize')).toEqual([[24]])
    expect(wrapper.emitted('change')).toHaveLength(1)
  })
})
