<script setup lang="ts">
import { Aim, ArrowRight, Cpu, EditPen, Lightning, Lock, TrendCharts } from '@element-plus/icons-vue'
import type { Component } from 'vue'
import { useRouter } from 'vue-router'

interface Differentiator {
  icon: Component
  title: string
  desc: string
}

const router = useRouter()

const DIFFERENTIATORS: Differentiator[] = [
  {
    icon: Lightning,
    title: '完整求职流程',
    desc: '简历、职位、面试、知识库放在同一处，不用来回切换。',
  },
  {
    icon: Cpu,
    title: '双 AI 交叉出题',
    desc: '两个模型分别出题并互相校验，减少单一模型的盲区。',
  },
  {
    icon: Aim,
    title: '答案有出处',
    desc: '每道题都能回到知识库原文，不靠模型记忆硬编。',
  },
  {
    icon: TrendCharts,
    title: '错题本盯薄弱点',
    desc: '按错误类型归集，重练到真正掌握而不是看一遍答案。',
  },
  {
    icon: EditPen,
    title: '简历精修与 PDF 导出',
    desc: '逐段改写表达，导出后原有版式不会乱。',
  },
  {
    icon: Lock,
    title: '资料仅自己可见',
    desc: '账号之间数据隔离，简历和面试记录不对外公开。',
  },
]

function askAgent(): void {
  void router.push({ path: '/chat', query: { agent: '1' } })
}
</script>

<template>
  <div class="diff-screen">
    <header class="section-head">
      <h2 class="section-title">为什么选择 MindForge</h2>
      <p class="section-sub">不是把功能堆在一起，而是围绕一次完整的求职过程设计。</p>
    </header>

    <div class="diff-grid">
      <div v-for="d in DIFFERENTIATORS" :key="d.title" class="diff-item">
        <el-icon class="diff-icon" :size="18">
          <component :is="d.icon" />
        </el-icon>
        <div class="diff-body">
          <span class="diff-title">{{ d.title }}</span>
          <span class="diff-desc">{{ d.desc }}</span>
        </div>
      </div>
    </div>

    <div class="diff-cta">
      <span class="diff-cta__text">有具体的求职问题？</span>
      <button type="button" class="diff-cta__btn" @click="askAgent">
        <span>直接问求职助手</span>
        <el-icon><ArrowRight /></el-icon>
      </button>
    </div>
  </div>
</template>

<style scoped>
.diff-screen {
  display: flex;
  flex-direction: column;
  width: 100%;
}

.section-head {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: clamp(24px, 3.6vh, 40px);
}

.section-title {
  margin: 0;
  font-size: clamp(26px, 2.7vw, 34px);
  font-weight: var(--mf-weight-semibold);
  letter-spacing: -0.025em;
  line-height: 1.2;
  color: var(--mf-text-primary);
}

.section-sub {
  margin: 0;
  max-width: 640px;
  font-size: 14px;
  line-height: 1.65;
  color: var(--mf-text-secondary);
}

.diff-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0 clamp(24px, 4vw, 48px);
}

.diff-item {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  padding: clamp(18px, 2.6vh, 26px) 0;
  border-top: 1px solid var(--mf-border-soft);
}

.diff-icon {
  flex: none;
  margin-top: 2px;
  color: var(--mf-text-tertiary);
}

.diff-body {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.diff-title {
  font-size: 14.5px;
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-primary);
}

.diff-desc {
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--mf-text-secondary);
}

.diff-cta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-3);
  align-items: center;
  padding: 18px 0;
  border-top: 1px solid var(--mf-border-soft);
}

.diff-cta__text {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.diff-cta__btn {
  display: inline-flex;
  gap: 5px;
  align-items: center;
  padding: 0;
  font-size: var(--mf-font-sm);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-primary-text);
  cursor: pointer;
  background: none;
  border: none;
}

.diff-cta__btn .el-icon {
  transition: transform var(--mf-duration-fast) var(--mf-ease-out);
}

.diff-cta__btn:hover .el-icon {
  transform: translateX(3px);
}

@media (max-width: 900px) {
  .diff-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .diff-grid {
    grid-template-columns: 1fr;
  }
}
</style>
