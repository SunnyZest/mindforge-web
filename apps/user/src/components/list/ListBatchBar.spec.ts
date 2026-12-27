import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { describe, expect, it } from 'vitest'

import ListBatchBar from './ListBatchBar.vue'

const ElButtonStub = defineComponent({
  name: 'ElButton',
  props: {
    type: { type: String, default: '' },
    size: { type: String, default: '' },
    disabled: { type: Boolean, default: false },
    loading: { type: Boolean, default: false },
  },
  emits: ['click'],
  setup(props, { slots, emit }) {
    return () =>
      h(
        'button',
        {
          disabled: props.disabled,
          class: { 'is-loading': props.loading },
          'data-type': props.type,
          'data-size': props.size,
          onClick: () => emit('click'),
        },
        slots.default?.(),
      )
  },
})

function mountBar(props: Record<string, unknown> = {}) {
  return mount(ListBatchBar, {
    props: { selectedCount: 2, totalCount: 5, unit: '个职位', ...props },
    global: { components: { ElButton: ElButtonStub } },
  })
}

function buttonByText(wrapper: ReturnType<typeof mountBar>, text: string) {
  const button = wrapper.findAll('button').find((b) => b.text().includes(text))
  if (!button) throw new Error(`找不到按钮：${text}`)
  return button
}

describe('ListBatchBar', () => {
  it('显示已选 / 总数 / 单位，与重构前的文案一致', () => {
    const wrapper = mountBar()

    expect(wrapper.find('.batch-bar__tip').text().replace(/\s+/g, ' ')).toBe(
      '已选择 2 / 5 个职位',
    )
  })

  it('三个按钮分别抛出 select-all / clear / remove', async () => {
    const wrapper = mountBar()

    await buttonByText(wrapper, '全选本页').trigger('click')
    await buttonByText(wrapper, '清空已选').trigger('click')
    await buttonByText(wrapper, '批量删除').trigger('click')

    expect(wrapper.emitted('select-all')).toHaveLength(1)
    expect(wrapper.emitted('clear')).toHaveLength(1)
    expect(wrapper.emitted('remove')).toHaveLength(1)
  })

  it('没有勾选时批量删除按钮禁用；deleting 时处于 loading', () => {
    const empty = mountBar({ selectedCount: 0 })
    expect(buttonByText(empty, '批量删除').attributes('disabled')).toBeDefined()

    const deleting = mountBar({ deleting: true })
    expect(buttonByText(deleting, '批量删除').classes()).toContain('is-loading')
  })
})
