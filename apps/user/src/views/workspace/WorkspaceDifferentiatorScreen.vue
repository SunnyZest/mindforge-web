<script setup lang="ts">
import {
  Aim,
  CircleCheck,
  Cpu,
  EditPen,
  Lightning,
  Lock,
  TrendCharts,
} from '@element-plus/icons-vue'
import type { Component } from 'vue'

interface Differentiator {
  icon: Component
  badge: string
  title: string
  vsTraditional: string
  mindforgeAdvantage: string
  accentColor: string
}

const DIFFERENTIATORS: Differentiator[] = [
  {
    icon: Lightning,
    badge: '完整流程',
    title: '从零散准备到完整流程',
    vsTraditional: '传统求职平台或普通改简历工具只做单点，简历、职位要求与面试题目完全脱节。',
    mindforgeAdvantage:
      'MindForge 把简历优化、职位分析、投递管理和模拟面试串成一条线，围绕目标岗位持续提升，越准备越有方向。',
    accentColor: '#3b82f6',
  },
  {
    icon: Cpu,
    badge: '双 AI 出题',
    title: '双 AI 交叉出题，追问更深',
    vsTraditional: '通用 AI 问答只能给出泛泛而谈的模板答案，不会结合你的真实经历深入追问。',
    mindforgeAdvantage:
      '两套 AI 交替出题 —— 一套深挖逻辑与原理，一套从实战角度挑问题，再结合你的项目经历和目标岗位生成追问，一个有遗漏，另一个补上。',
    accentColor: '#8b5cf6',
  },
  {
    icon: Aim,
    badge: '答案有出处',
    title: '你的专属资料库，答案有出处',
    vsTraditional: '遇到小众技术或公司内部方案时，通用 AI 容易凭空编答案，你没法确认它对不对。',
    mindforgeAdvantage:
      '问答时优先结合你上传的资料，并在回答里标出原文出处，每一句都有据可查。',
    accentColor: '#06b6d4',
  },
  {
    icon: TrendCharts,
    badge: '复盘提升',
    title: '错题本帮你盯住薄弱点',
    vsTraditional: '传统刷题平台千人一面推题，面试完没有错题归集，不知道哪里薄弱、无法精准补强。',
    mindforgeAdvantage:
      '每场模拟面试后，AI 自动整理失分题、按知识点归类，支持单题重练并记录每次进步。',
    accentColor: '#f43f5e',
  },
  {
    icon: EditPen,
    badge: '一键精修',
    title: 'AI 简历精修 + 专业 PDF 导出',
    vsTraditional: '自己改简历没方向，花钱找人改等几天才反馈一版，来回沟通效率极低且不可控。',
    mindforgeAdvantage:
      'AI 逐段给出改写建议，一键采纳立即更新；预览满意后一键导出 A4 排版 PDF，几分钟完成简历精修。',
    accentColor: '#f59e0b',
  },
  {
    icon: Lock,
    badge: '隐私保护',
    title: '简历与求职资料只属于你',
    vsTraditional: '传统招聘工具或公开 AI 会将你的简历、经历沉淀为公开训练数据，求职意向存在向现公司或第三方泄露的风险。',
    mindforgeAdvantage:
      '简历、目标职位和问答记录只保存在你的账号下，加密存储，绝不用于公网模型训练。',
    accentColor: '#10b981',
  },
]
</script>

<template>
  <div class="diff-screen">
    <!-- 屏头 -->
    <div v-reveal="{ delay: 0, duration: 720 }" class="screen-meta">
      <div>
        <div class="screen-tag">04 · 为什么选择我们</div>
        <h2 class="screen-title">为什么选择 MindForge AI？</h2>
      </div>
    </div>

    <!-- 差异化优势卡片网格 -->
    <div class="diff-grid">
      <div
        v-for="(d, idx) in DIFFERENTIATORS"
        :key="d.title"
        v-reveal="{ delay: (idx % 3) * 100, beam: true }"
        class="diff-card"
      >
        <div class="diff-card__head">
          <div
            class="diff-card__icon"
            :style="{ color: d.accentColor }"
          >
            <el-icon :size="20"><component :is="d.icon" /></el-icon>
          </div>
          <span
            class="diff-card__badge"
            :style="{ color: d.accentColor }"
          >
            {{ d.badge }}
          </span>
        </div>

        <h3 class="diff-card__title">{{ d.title }}</h3>

        <div class="diff-card__block diff-card__block--vs">
          <span class="diff-label diff-label--vs">传统工具 / 通用 AI 痛点</span>
          <p class="diff-text diff-text--vs">{{ d.vsTraditional }}</p>
        </div>

        <div class="diff-card__block diff-card__block--pro">
          <div class="diff-label diff-label--pro">
            <el-icon><CircleCheck /></el-icon>
            <span>MindForge 专属优势</span>
          </div>
          <p class="diff-text diff-text--pro">{{ d.mindforgeAdvantage }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.diff-screen {
  display: flex;
  flex-direction: column;
  width: 100%;
}

.screen-meta {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: var(--mf-space-6);
}

.screen-tag {
  display: inline-flex;
  align-items: center;
  color: var(--mf-success-text);
  font-size: 11px;
  font-weight: var(--mf-weight-bold);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  margin-bottom: 8px;
}

.screen-title {
  margin: 0 0 4px;
  font-size: clamp(24px, 2.8vw, 32px);
  font-weight: var(--mf-weight-bold);
  letter-spacing: -0.02em;
  color: var(--mf-text-primary);
}

/* 6 项优势：无卡片容器，一行分隔线 */
.diff-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0 var(--mf-space-8);
}

.diff-card {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-3);
  padding: var(--mf-space-5) 0;
  border-top: 1px solid var(--mf-border-soft);
}

.diff-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.diff-card__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
}

.diff-card__badge {
  font-size: 11px;
  font-weight: var(--mf-weight-semibold);
}

.diff-card__title {
  margin: 0;
  font-size: 17px;
  font-weight: var(--mf-weight-bold);
  color: var(--mf-text-primary);
  line-height: 1.35;
}

.diff-card__block {
  font-size: var(--mf-font-xs);
  line-height: 1.55;
}

.diff-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-bottom: 4px;
  font-size: 11px;
  font-weight: var(--mf-weight-semibold);
}

.diff-label--vs {
  color: var(--mf-text-tertiary);
}

.diff-text--vs {
  margin: 0;
  color: var(--mf-text-secondary);
}

.diff-label--pro {
  color: var(--mf-primary);
}

.diff-text--pro {
  margin: 0;
  color: var(--mf-text-primary);
  font-weight: var(--mf-weight-medium);
}

@media (max-width: 1024px) {
  .diff-grid {
    grid-template-columns: 1fr;
  }
}
</style>
