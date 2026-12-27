import ElementPlus from 'element-plus'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import type { PromptOptionVO } from '@mindforge/shared'

import ChatComposer from './ChatComposer.vue'

/**
 * 输入区（composer）的组件回归：
 *   - 文案按「是否开启求职助手 / 是否有简历 / 是否深度思考」切换，不再出现误导的「优先参考你的资料」；
 *   - 开关 / 发送 / 停止 / Enter 快捷键 / 禁用态都按协议 emit；
 *   - 风格下拉只在「通用顾问 + 有可选风格」时出现。
 */
const OPTIONS: PromptOptionVO[] = [
  { id: 'p1', label: '严谨', description: '先结论后论据', isDefault: true },
  { id: 'p2', label: '简洁', description: null, isDefault: false },
]

function baseProps() {
  return {
    modelValue: '',
    sending: false,
    enableAgent: false,
    enableThinking: false,
    promptOptions: [] as PromptOptionVO[],
    selectedPromptId: '',
    canSend: false,
    hasResume: true,
  }
}

function mountComposer(overrides: Partial<ReturnType<typeof baseProps>> = {}) {
  return mount(ChatComposer, {
    props: { ...baseProps(), ...overrides },
    global: { plugins: [ElementPlus] },
  })
}

function buttonByText(wrapper: ReturnType<typeof mountComposer>, text: string) {
  const button = wrapper.findAll('button').find((b) => b.text().includes(text))
  if (!button) throw new Error(`找不到按钮：${text}`)
  return button
}

describe('ChatComposer', () => {
  describe('占位符与提示文案', () => {
    it('默认（通用顾问、有简历）：提示不读取简历职位，不再写「优先参考你的资料」', () => {
      const wrapper = mountComposer()

      expect(wrapper.find('textarea').attributes('placeholder')).toBe(
        '问点什么…（Enter 发送，Shift+Enter 换行）',
      )
      expect(wrapper.find('.composer__hint').text()).toBe('通用顾问 · 不读取简历与职位')
      expect(wrapper.text()).not.toContain('优先参考你的资料')
    })

    it('求职助手 + 有简历：占位符举看板/岗位类例子，提示基于看板简历错题本', () => {
      const wrapper = mountComposer({ enableAgent: true, hasResume: true })

      expect(wrapper.find('textarea').attributes('placeholder')).toBe(
        '试试问：帮我看一下最近投了哪些岗位，针对字节跳动出一道高频面试题…（Enter 发送）',
      )
      expect(wrapper.find('.composer__hint').text()).toBe('基于看板、简历、错题本回答')
    })

    it('求职助手 + 零简历：占位符和提示都改成「从零写第一版简历」的口径', () => {
      const wrapper = mountComposer({ enableAgent: true, hasResume: false })

      expect(wrapper.find('textarea').attributes('placeholder')).toBe(
        '比如：我想投 Java 后端，还没写过简历，帮我从零起一版…（Enter 发送）',
      )
      expect(wrapper.find('.composer__hint').text()).toBe('零简历模式 · 先聊出第一版简历')
    })

    it('通用顾问 + 深度思考：提示说明会变慢；助手 + 深度思考时追加后缀', () => {
      expect(
        mountComposer({ enableThinking: true }).find('.composer__hint').text(),
      ).toBe('深度思考已开启，回答会更慢但更深入')

      expect(
        mountComposer({ enableAgent: true, enableThinking: true }).find('.composer__hint').text(),
      ).toBe('基于看板、简历、错题本回答 · 深度思考')

      expect(
        mountComposer({ enableAgent: true, hasResume: false, enableThinking: true })
          .find('.composer__hint')
          .text(),
      ).toBe('零简历模式 · 先聊出第一版简历 · 深度思考')
    })
  })

  describe('模式开关', () => {
    it('点击「求职助手」/「深度思考」抛出对应的 update 事件', async () => {
      const wrapper = mountComposer({ enableAgent: false, enableThinking: false })

      await buttonByText(wrapper, '求职助手').trigger('click')
      expect(wrapper.emitted('update:enableAgent')).toEqual([[true]])

      await buttonByText(wrapper, '深度思考').trigger('click')
      expect(wrapper.emitted('update:enableThinking')).toEqual([[true]])
      expect(wrapper.emitted('update:enableAgent')).toHaveLength(1)
    })

    it('已开启时点击传回 false，按钮带高亮 class', async () => {
      const wrapper = mountComposer({ enableAgent: true, enableThinking: true })

      const agentBtn = buttonByText(wrapper, '求职助手')
      const thinkBtn = buttonByText(wrapper, '深度思考')
      expect(agentBtn.classes()).toContain('agent-toggle--on')
      expect(thinkBtn.classes()).toContain('agent-toggle--on')

      await agentBtn.trigger('click')
      expect(wrapper.emitted('update:enableAgent')).toEqual([[false]])
      await thinkBtn.trigger('click')
      expect(wrapper.emitted('update:enableThinking')).toEqual([[false]])
    })

    it('发送中：两个开关与发送按钮都禁用，且不抛事件', async () => {
      const wrapper = mountComposer({ sending: true, enableAgent: true, canSend: true })

      const agentBtn = buttonByText(wrapper, '求职助手')
      const thinkBtn = buttonByText(wrapper, '深度思考')
      expect(agentBtn.attributes('disabled')).toBeDefined()
      expect(thinkBtn.attributes('disabled')).toBeDefined()

      await agentBtn.trigger('click')
      await thinkBtn.trigger('click')
      expect(wrapper.emitted('update:enableAgent')).toBeUndefined()
      expect(wrapper.emitted('update:enableThinking')).toBeUndefined()
    })
  })

  describe('输入、快捷键与发送 / 停止', () => {
    it('输入变化抛 update:modelValue', async () => {
      const wrapper = mountComposer()

      await wrapper.find('textarea').setValue('帮我改简历')

      expect(wrapper.emitted('update:modelValue')).toEqual([['帮我改简历']])
    })

    it('Enter 抛 send，Shift+Enter 不抛（换行）', async () => {
      const wrapper = mountComposer({ modelValue: '你好', canSend: true })
      const textarea = wrapper.find('textarea')

      await textarea.trigger('keydown', { key: 'Enter', shiftKey: true })
      expect(wrapper.emitted('send')).toBeUndefined()

      await textarea.trigger('keydown', { key: 'Enter' })
      expect(wrapper.emitted('send')).toHaveLength(1)
    })

    it('发送按钮按 canSend 启用 / 禁用；点击抛 send', async () => {
      const disabled = mountComposer({ canSend: false, modelValue: '有空内容但发送中?' })
      expect(buttonByText(disabled, '发送').attributes('disabled')).toBeDefined()
      await buttonByText(disabled, '发送').trigger('click')
      expect(disabled.emitted('send')).toBeUndefined()

      const enabled = mountComposer({ canSend: true, modelValue: '可以发' })
      expect(buttonByText(enabled, '发送').attributes('disabled')).toBeUndefined()
      await buttonByText(enabled, '发送').trigger('click')
      expect(enabled.emitted('send')).toHaveLength(1)
    })

    it('发送中显示「停止」，点击抛 stop；未发送时不显示停止', async () => {
      const idle = mountComposer({ sending: false })
      expect(idle.text()).not.toContain('停止')

      // 真实页面里 sending=true 时 canSend 计算为 false（stream.canSend 里带 !sending）
      const sending = mountComposer({ sending: true, canSend: false })
      await buttonByText(sending, '停止').trigger('click')
      expect(sending.emitted('stop')).toHaveLength(1)
      expect(buttonByText(sending, '发送').attributes('disabled')).toBeDefined()
    })
  })

  describe('回答风格下拉', () => {
    it('通用顾问且有可选风格时显示风格下拉；没有选项时退回通用提示', () => {
      const withOptions = mountComposer({ enableAgent: false, promptOptions: OPTIONS })
      expect(withOptions.find('.style-select').exists()).toBe(true)
      expect(withOptions.find('.composer__hint').exists()).toBe(false)

      const noOptions = mountComposer({ enableAgent: false, promptOptions: [] })
      expect(noOptions.find('.style-select').exists()).toBe(false)
      expect(noOptions.find('.composer__hint').text()).toBe('通用顾问 · 不读取简历与职位')
    })

    it('求职助手模式下不显示风格下拉（由助手自行决策），而是显示助手提示', () => {
      const wrapper = mountComposer({ enableAgent: true, promptOptions: OPTIONS })

      expect(wrapper.find('.style-select').exists()).toBe(false)
      expect(wrapper.find('.composer__hint').text()).toBe('基于看板、简历、错题本回答')
    })
  })
})
