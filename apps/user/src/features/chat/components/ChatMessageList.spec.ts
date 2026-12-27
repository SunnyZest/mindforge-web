import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import type { ChatToolTraceItem, SourceVO } from '@mindforge/shared'

import type { ChatMessageItem } from '../types/chat.types'
import ChatMessageList from './ChatMessageList.vue'

/**
 * 消息区的组件级回归：
 *   - 零简历 / 有简历两套快捷问题与空态文案（P0 改动的核心可见行为）；
 *   - 助手消息走 Markdown（表格不再露出 `|`）；临时消息（err-/partial-）不能打分；
 *   - 流式等待文案按助手模式 / 知识库上下文切换。
 */

const SOURCE: SourceVO = {
  chunkId: 'chunk-1',
  documentId: 'doc-1',
  documentName: '简历.docx',
  pageNo: 2,
  score: 0.9,
}

const NEW_USER_PROMPTS = [
  '我是应届生，想投 Java 后端，帮我从零列一份简历框架',
  '我有一段实习或项目经历，帮我写成「动作 + 结果」的 STAR 要点',
  '我贴一段 JD 给你，看看我还缺什么经历',
]

function makeMessage(overrides: Partial<ChatMessageItem> = {}): ChatMessageItem {
  return {
    messageId: 'm-1',
    role: 'ASSISTANT',
    content: '内容',
    modelName: null,
    sources: [],
    createdAt: null,
    ...overrides,
  }
}

function mountList(props: Record<string, unknown> = {}) {
  return mount(ChatMessageList, {
    props: {
      messages: [] as ChatMessageItem[],
      loading: false,
      sending: false,
      enableAgent: true,
      streamingText: '',
      streamingSources: [] as SourceVO[],
      streamingToolTrace: [] as ChatToolTraceItem[],
      hasKnowledgeBase: false,
      hasResume: true,
      ...props,
    },
    global: {
      // 这些是 unplugin-vue-components 在生产构建时注入的 Element Plus 组件，测试里给轻量替身
      components: {
        'el-empty': {
          props: ['description', 'imageSize'],
          template: '<div class="fake-empty">{{ description }}</div>',
        },
        'el-icon': { template: '<span class="fake-icon"><slot /></span>' },
      },
      directives: { loading: {} },
      config: { warnHandler: () => {} },
    },
  })
}

describe('ChatMessageList', () => {
  describe('空态与快捷问题', () => {
    it('零简历（hasResume=false）：给出 3 条新用户快捷问题，点击抛出 use-starter', async () => {
      const wrapper = mountList({ hasResume: false })
      const chips = wrapper.findAll('.starter-chip')

      expect(chips).toHaveLength(3)
      expect(chips.map((c) => c.text())).toEqual(NEW_USER_PROMPTS)
      expect(wrapper.find('.fake-empty').text()).toContain('先不用上传简历')

      await chips[0].trigger('click')
      expect(wrapper.emitted('use-starter')?.[0]).toEqual([NEW_USER_PROMPTS[0]])
    })

    it('有简历（默认）：还是原来那 3 条依赖投递/错题数据的快捷问题', () => {
      const wrapper = mountList()
      const chips = wrapper.findAll('.starter-chip')

      expect(chips).toHaveLength(3)
      expect(chips[0].text()).toContain('最近投了哪些岗位')
      expect(wrapper.find('.fake-empty').text()).toContain('求职助手已就绪')
    })

    it('通用顾问（enableAgent=false）：空态文案改为知识库问答口径', () => {
      const wrapper = mountList({ enableAgent: false, hasResume: false })
      const desc = wrapper.find('.fake-empty').text()

      expect(desc).toContain('优先基于知识库资料回答')
      expect(desc).not.toContain('上传简历')
    })

    it('加载中或正在发送时不显示空态', () => {
      expect(mountList({ loading: true }).find('.chat-empty').exists()).toBe(false)
      expect(mountList({ sending: true }).find('.chat-empty').exists()).toBe(false)
    })
  })

  describe('消息渲染', () => {
    it('助手消息里的 Markdown 表格渲染成真表格，不再露出竖线', () => {
      const md = '| 维度 | Redis |\n| --- | --- |\n| 定位 | 缓存 |'
      const wrapper = mountList({ messages: [makeMessage({ content: md })] })

      expect(wrapper.find('.msg--assistant table').exists()).toBe(true)
      expect(wrapper.find('.msg--assistant th').text()).toBe('维度')
      expect(wrapper.find('.msg__text').text()).not.toContain('|')
    })

    it('用户消息按纯文本展示，不解析 Markdown', () => {
      const wrapper = mountList({
        messages: [makeMessage({ role: 'USER', content: '**不是加粗** | 也不是表格' })],
      })

      expect(wrapper.find('.msg--user strong').exists()).toBe(false)
      expect(wrapper.find('.msg__text').text()).toBe('**不是加粗** | 也不是表格')
    })

    it('引用来源可点击：抛出 open-source；持久化助手消息显示反馈按钮并抛出 feedback', async () => {
      const assistant = makeMessage({ messageId: 'm-done', sources: [SOURCE] })
      const wrapper = mountList({ messages: [assistant] })

      const src = wrapper.find('.src')
      expect(src.text()).toContain('简历.docx')
      await src.trigger('click')
      expect(wrapper.emitted('open-source')?.[0]).toEqual([SOURCE])

      const buttons = wrapper.findAll('.fb__btn')
      expect(buttons).toHaveLength(2)
      await buttons[0].trigger('click')
      expect(wrapper.emitted('feedback')?.[0]).toEqual([assistant, 'UP'])
      await buttons[1].trigger('click')
      expect(wrapper.emitted('feedback')?.[1]).toEqual([assistant, 'DOWN'])
    })

    it('临时气泡（err- / partial-）与用户消息没有反馈按钮', () => {
      const wrapper = mountList({
        messages: [
          makeMessage({ messageId: 'err-1', content: '⚠️ 发送失败' }),
          makeMessage({ messageId: 'partial-2', content: '半截（已停止生成）' }),
          makeMessage({ messageId: 'm-user', role: 'USER', content: '问题' }),
        ],
      })

      expect(wrapper.findAll('.fb__btn')).toHaveLength(0)
    })
  })

  describe('流式生成中', () => {
    it('还没出字：按助手模式 / 知识库上下文显示对应等待文案', () => {
      expect(
        mountList({ sending: true, enableAgent: true }).find('.msg__thinking').text(),
      ).toContain('求职助手正在理解你的问题')

      expect(
        mountList({ sending: true, enableAgent: false }).find('.msg__thinking').text(),
      ).toContain('正在思考回答')

      expect(
        mountList({ sending: true, enableAgent: false, hasKnowledgeBase: true })
          .find('.msg__thinking')
          .text(),
      ).toContain('正在同时查找你的资料和官方智库')

      const withTrace = mountList({
        sending: true,
        enableAgent: true,
        streamingToolTrace: [{ callId: 'c1', toolName: 'x', status: 'running' }],
      })
      expect(withTrace.find('.msg__thinking').text()).toContain('助手正在整理查询结果并生成回答')
    })

    it('已出字：渲染增量文本（Markdown）并显示光标与流式来源', () => {
      const wrapper = mountList({
        sending: true,
        streamingText: '| A | B |\n| --- | --- |\n| 1 | 2 |',
        streamingSources: [SOURCE],
      })

      expect(wrapper.find('.msg--assistant table').exists()).toBe(true)
      expect(wrapper.find('.caret').exists()).toBe(true)
      expect(wrapper.find('.srcs__label').text()).toContain('参考了 1 处')
    })
  })
})
