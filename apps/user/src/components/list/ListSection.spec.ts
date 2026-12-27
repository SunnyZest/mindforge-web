import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import ListSection from './ListSection.vue'

/** v-loading 由 Element Plus 注册；这里只验证指令被挂上（loading 布尔值原样传下去） */
const loadingDirective = {
  mounted(el: HTMLElement, binding: { value?: boolean }) {
    el.dataset.loading = String(Boolean(binding.value))
  },
  updated(el: HTMLElement, binding: { value?: boolean }) {
    el.dataset.loading = String(Boolean(binding.value))
  },
}

function mountSection(props: Record<string, unknown> = {}) {
  return mount(ListSection, {
    props: { title: '全部简历', count: 3, unit: '份', ...props },
    slots: { default: '<article class="row">第一条</article>' },
    global: { directives: { loading: loadingDirective } },
  })
}

describe('ListSection', () => {
  it('渲染区块标题、数量与单位，以及默认插槽内容', () => {
    const wrapper = mountSection()

    expect(wrapper.find('.mf-section').exists()).toBe(true)
    expect(wrapper.find('.mf-section__title').text()).toContain('全部简历')
    expect(wrapper.find('.mf-section__count').text()).toBe('3 份')
    expect(wrapper.find('.mf-list .row').text()).toBe('第一条')
    expect(wrapper.find('.mf-list').attributes('data-loading')).toBe('false')
  })

  it('loading 原样透传给列表容器的 v-loading', async () => {
    const wrapper = mountSection({ title: '面试记录', count: 12, unit: '场', loading: true })
    expect(wrapper.find('.mf-list').attributes('data-loading')).toBe('true')

    await wrapper.setProps({ loading: false })
    expect(wrapper.find('.mf-list').attributes('data-loading')).toBe('false')
  })
})
