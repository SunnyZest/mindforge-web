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
    badge: '闭环飞轮',
    title: '从割裂准备到全链路闭环',
    vsTraditional: '传统求职平台或普通改简历工具只做单点，简历、职位要求与面试题目完全脱节。',
    mindforgeAdvantage:
      'MindForge 将简历优化、JD 解析、投递管控与模拟面试紧密串联，以目标岗位为导向持续迭代求职能力，形成闭环飞轮。',
    accentColor: '#3b82f6',
  },
  {
    icon: Cpu,
    badge: '双核智能',
    title: '双核大模型深度交叉命题',
    vsTraditional: '通用 AI 问答只能生成泛泛而谈的网推八股文，无法结合求职者真实经历展开深度压力面。',
    mindforgeAdvantage:
      '两套大模型交叉命题 —— 一套从逻辑与原理深挖，一套从工程与实战视角挑刺，再结合你的项目经历与目标 JD 生成追问，单一模型的思维盲区会被另一套补上。',
    accentColor: '#8b5cf6',
  },
  {
    icon: Aim,
    badge: '精准溯源',
    title: '私域 RAG 知识库，零幻觉溯源',
    vsTraditional: '遇到小众或企业内部定制化技术时，通用模型容易凭空捏造答案，缺乏参考信度。',
    mindforgeAdvantage:
      '内置企业级私域向量数据库，问答时强制结合你的知识库文档，并在回复中直接高亮显示原文出处与切片来源。',
    accentColor: '#06b6d4',
  },
  {
    icon: TrendCharts,
    badge: '闭环复盘',
    title: '错题本驱动薄弱点精准攻克',
    vsTraditional: '传统刷题平台千人一面推题，面试完没有错题归集，不知道哪里薄弱、无法精准补强。',
    mindforgeAdvantage:
      'AI 自动归集每场面试失分题，按知识分类标注薄弱点，支持单题重练并追踪刷分进阶轨迹，真正做到面试复盘闭环。',
    accentColor: '#f43f5e',
  },
  {
    icon: EditPen,
    badge: '一键精修',
    title: 'AI 简历精修 + 专业 PDF 导出',
    vsTraditional: '自己改简历没方向，花钱找人改等几天才反馈一版，来回沟通效率极低且不可控。',
    mindforgeAdvantage:
      'AI 逐段生成量化改写建议，一键采纳实时更新，所见即所得预览后 A4 排版 PDF 一键导出，秒级完成简历精修全流程。',
    accentColor: '#f59e0b',
  },
  {
    icon: Lock,
    badge: '隐私沙箱',
    title: '求职资产私有隔离与数据零泄露',
    vsTraditional: '传统招聘工具或公开 AI 会将你的简历、经历沉淀为公开训练数据，求职意向存在向现公司或第三方泄露的风险。',
    mindforgeAdvantage:
      '个人简历、意向 JD 与问答面经全程处于专属隔离沙箱中，严格遵循企业级私有加密存储，绝不参与公网模型训练，坚决守护求职隐私。',
    accentColor: '#10b981',
  },
]
</script>

<template>
  <div class="diff-screen">
    <!-- 屏头 -->
    <div v-reveal="{ delay: 0, duration: 720 }" class="screen-meta">
      <div>
        <div class="screen-tag">04 · 平台优势 (WHY MINDFORGE)</div>
        <h2 class="screen-title">为什么选择 MindForge AI？</h2>
        <p class="screen-desc">
          对比传统求职招聘平台与泛通用 AI 助手，我们为技术求职者量身打造的六大专精能力
        </p>
      </div>
      <div class="screen-tip">
        <span>PRO ADVANTAGES</span>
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
        <div class="card-glow-line" :style="{ backgroundColor: d.accentColor }" />
        <div class="diff-card__head">
          <div
            class="diff-card__icon"
            :style="{
              backgroundColor: `${d.accentColor}18`,
              color: d.accentColor,
            }"
          >
            <el-icon :size="20"><component :is="d.icon" /></el-icon>
          </div>
          <span
            class="diff-card__badge"
            :style="{
              color: d.accentColor,
              borderColor: `${d.accentColor}40`,
              backgroundColor: `${d.accentColor}12`,
            }"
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
  padding: 3px 10px;
  background: rgba(16, 185, 129, 0.1);
  border: 1px solid rgba(16, 185, 129, 0.28);
  border-radius: var(--mf-radius-pill);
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

.screen-desc {
  margin: 0;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
}

.screen-tip {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

.diff-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--mf-space-5);
}

.diff-card {
  position: relative;
  background: color-mix(in srgb, var(--mf-bg-surface) 42%, transparent);
  border: 1px solid color-mix(in srgb, var(--mf-border) 35%, transparent);
  border-radius: var(--mf-radius-xl);
  padding: var(--mf-space-5);
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-4);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  transition: all var(--mf-duration-fast) var(--mf-ease-out);
  overflow: hidden;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.03);
}

.diff-card:hover {
  border-color: var(--mf-border-strong);
  transform: translateY(-4px);
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.06);
}

.card-glow-line {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2.5px;
  opacity: 0;
  transition: opacity var(--mf-duration-fast) ease;
}

.diff-card:hover .card-glow-line {
  opacity: 1;
}

.diff-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.diff-card__icon {
  width: 38px;
  height: 38px;
  border-radius: var(--mf-radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform var(--mf-duration-fast) var(--mf-ease-spring);
}

.diff-card:hover .diff-card__icon {
  transform: scale(1.08) rotate(3deg);
}

.diff-card__badge {
  font-size: 11px;
  font-weight: var(--mf-weight-semibold);
  padding: 3px 10px;
  border-radius: var(--mf-radius-pill);
  border: 1px solid;
}

.diff-card__title {
  margin: 0;
  font-size: 17px;
  font-weight: var(--mf-weight-bold);
  color: var(--mf-text-primary);
  line-height: 1.35;
}

.diff-card__block {
  border-radius: var(--mf-radius-md);
  padding: 10px 12px;
  font-size: var(--mf-font-xs);
  line-height: 1.55;
}

.diff-card__block--vs {
  background: color-mix(in srgb, var(--mf-bg-surface) 35%, transparent);
  border: 1px dashed color-mix(in srgb, var(--mf-border) 30%, transparent);
}

.diff-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  font-weight: var(--mf-weight-semibold);
  margin-bottom: 4px;
}

.diff-label--vs {
  color: var(--mf-text-tertiary);
}

.diff-text--vs {
  margin: 0;
  color: var(--mf-text-secondary);
}

.diff-card__block--pro {
  background: color-mix(in srgb, var(--mf-primary) 6%, transparent);
  border: 1px solid color-mix(in srgb, var(--mf-primary) 22%, transparent);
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
