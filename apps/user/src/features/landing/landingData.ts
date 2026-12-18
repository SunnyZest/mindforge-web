import {
  Briefcase,
  Calendar,
  ChatDotRound,
  Collection,
  Document,
  Microphone,
  TrendCharts,
  Trophy,
} from '@element-plus/icons-vue'
import type { Component } from 'vue'

export interface FlowStep {
  index: string
  title: string
  desc: string
  icon: Component
  path: string
}

export interface CapabilityItem {
  title: string
  desc: string
  icon: Component
  path: string
  tone: 'flow' | 'ai' | 'result'
}

export const FLOW: FlowStep[] = [
  {
    index: '01',
    title: '简历与 JD 对齐',
    desc: '逐段找出表达缺口，保留事实，只改说法。导出 PDF 版式不乱。',
    icon: Document,
    path: '/resumes',
  },
  {
    index: '02',
    title: '投递看板与日历',
    desc: '每个职位的阶段、下一步时间和面试安排都在同一处。',
    icon: Briefcase,
    path: '/jobs',
  },
  {
    index: '03',
    title: '面试前有准备',
    desc: '按岗位出题，双 AI 交叉校验；每道题都能回到知识库原文。',
    icon: Microphone,
    path: '/interviews',
  },
  {
    index: '04',
    title: '复盘到掌握',
    desc: '错题按薄弱点归集，重练到真正会，而不是看一遍答案。',
    icon: TrendCharts,
    path: '/interviews?view=mistakes',
  },
]

export const CAPABILITIES: CapabilityItem[] = [
  {
    title: '简历精修',
    desc: '按目标岗位改写项目经历与关键词，避免空泛的「优化」。',
    icon: Document,
    path: '/resumes',
    tone: 'ai',
  },
  {
    title: '模拟面试',
    desc: '技术、行为、综合三类面试，题目结合你的简历和岗位。',
    icon: Microphone,
    path: '/interviews',
    tone: 'ai',
  },
  {
    title: 'Offer 对比',
    desc: '薪酬、技术、品牌、WLB、通勤五维打分，给出可解释的排序。',
    icon: Trophy,
    path: '/offers',
    tone: 'result',
  },
  {
    title: '知识库与搜索',
    desc: '面经、面试题、技术文档集中管理，检索结果带原文出处。',
    icon: Collection,
    path: '/knowledge',
    tone: 'flow',
  },
  {
    title: '面试日历',
    desc: '从邀约截图或邮件里识别时间地点，自动加入日程并提醒。',
    icon: Calendar,
    path: '/jobs?view=calendar',
    tone: 'flow',
  },
  {
    title: '求职助手',
    desc: '基于你的简历、职位和面试记录回答，不用重复交代背景。',
    icon: ChatDotRound,
    path: '/chat',
    tone: 'ai',
  },
]

export const PRINCIPLES = [
  {
    title: '一个上下文，贯穿全流程',
    desc: '简历、职位、面试、知识库共用同一份资料。换工具不用重新粘贴背景。',
  },
  {
    title: 'AI 负责准备，你负责决定',
    desc: '建议必须可解释、可追溯。简历改写保留事实，面试答案回到原文。',
  },
  {
    title: '数据只属于你',
    desc: '账号之间数据隔离，简历和面试记录不对外公开。',
  },
]