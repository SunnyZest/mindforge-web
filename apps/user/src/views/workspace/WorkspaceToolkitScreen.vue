<script setup lang="ts">
import {
  Aim,
  Calendar,
  EditPen,
  MagicStick,
  Microphone,
  Top,
  TrendCharts,
} from '@element-plus/icons-vue'
import type { Component } from 'vue'
import { useRouter } from 'vue-router'

const emit = defineEmits<{
  (e: 'navigate', screenIndex: number): void
}>()

const router = useRouter()

interface QuickTool {
  id: string
  title: string
  tag: string
  tagType: 'primary' | 'purple' | 'amber' | 'cyan' | 'rose' | 'emerald'
  desc: string
  icon: Component
  route: string
  color: string
}

const TOOLS: QuickTool[] = [
  {
    id: 'resume-edit',
    title: '简历 AI 精修',
    tag: '高频',
    tagType: 'primary',
    desc: '逐段量化改写建议 · STAR 法则改写 · PDF 导出',
    icon: EditPen,
    route: '/resumes',
    color: '#3b82f6',
  },
  {
    id: 'job-match',
    title: '岗位精准匹配',
    tag: '推荐',
    tagType: 'purple',
    desc: '硬技能重叠度分析 · 胜任力五类差距诊断',
    icon: Aim,
    route: '/jobs?view=grid',
    color: '#8b5cf6',
  },
  {
    id: 'interview-sim',
    title: '实战模拟面试',
    tag: '核心',
    tagType: 'amber',
    desc: '真题靶向命制 · 多轮动态深度追问 · 五维评分',
    icon: Microphone,
    route: '/interviews',
    color: '#f59e0b',
  },
  {
    id: 'calendar-ocr',
    title: '邀约截图识别',
    tag: '特色',
    tagType: 'cyan',
    desc: 'OCR 自动抽取面试时间、地点并落入日程看板',
    icon: Calendar,
    route: '/jobs?view=calendar',
    color: '#06b6d4',
  },
  {
    id: 'mistakes-train',
    title: '面试错题特训',
    tag: '攻坚',
    tagType: 'rose',
    desc: '针对 <75 分低分题专项重练，直到彻底攻破',
    icon: TrendCharts,
    route: '/interviews?view=mistakes',
    color: '#f43f5e',
  },
  {
    id: 'agent-qa',
    title: '求职 Agent 问答',
    tag: 'Agent',
    tagType: 'emerald',
    desc: '自主调度看板/简历/错题工具，双路混合检索',
    icon: MagicStick,
    route: '/chat?agent=1',
    color: '#10b981',
  },
]

function navigateTo(route: string): void {
  void router.push(route)
}
</script>

<template>
  <div class="toolkit-screen">
    <!-- 屏头 -->
    <div v-reveal="{ delay: 0, duration: 720 }" class="screen-meta">
      <div>
        <div class="screen-tag">03 · 算子中心 (TOOLKIT)</div>
        <h2 class="screen-title">高频 AI 算子快捷舱</h2>
        <p class="screen-desc">
          常用核心功能一触即发，无需层层翻找，精准解决当前求职痛点
        </p>
      </div>
      <div class="screen-tip">
        <span>6 HIGH-FREQ OPERATORS</span>
      </div>
    </div>

    <!-- 算子矩阵 3×2 网格 -->
    <div class="tools-matrix">
      <div
        v-for="(tool, idx) in TOOLS"
        :key="tool.id"
        v-reveal="{ delay: (idx % 3) * 80, beam: true }"
        class="tool-card"
        @click="navigateTo(tool.route)"
      >
        <div class="tool-glow-line" :style="{ backgroundColor: tool.color }" />

        <div
          class="tool-icon-box"
          :style="{
            backgroundColor: `${tool.color}18`,
            color: tool.color,
          }"
        >
          <el-icon :size="22">
            <component :is="tool.icon" />
          </el-icon>
        </div>

        <div class="tool-content">
          <div class="tool-head">
            <h4 class="tool-title">{{ tool.title }}</h4>
            <span
              class="tool-badge"
              :class="`badge-${tool.tagType}`"
            >
              {{ tool.tag }}
            </span>
          </div>
          <p class="tool-desc">{{ tool.desc }}</p>
        </div>

        <div class="tool-arrow">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
          </svg>
        </div>
      </div>
    </div>

    <!-- 底部全流程闭环指引条 -->
    <div v-reveal="{ delay: 320, duration: 750, beam: true }" class="toolkit-bottom-bar">
      <div class="bar-left">
        <span class="bar-pulse" />
        <span class="bar-text">求职闭环就绪 · 数据实时多端同步</span>
      </div>

      <button type="button" class="back-to-hero-btn" @click="emit('navigate', 0)">
        <el-icon><Top /></el-icon>
        <span>返回指挥舱 (顶部)</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.toolkit-screen {
  width: 100%;
  display: flex;
  flex-direction: column;
}

/* 屏头 */
.screen-meta {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: var(--mf-space-6);
}

.screen-tag {
  display: inline-flex;
  align-items: center;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  padding: 3px 10px;
  border-radius: var(--mf-radius-pill);
  margin-bottom: 8px;
  background: rgba(139, 92, 246, 0.12);
  border: 1px solid rgba(139, 92, 246, 0.28);
  color: #8b5cf6;
}

.screen-title {
  font-size: clamp(24px, 2.8vw, 32px);
  font-weight: var(--mf-weight-bold);
  color: var(--mf-text-primary);
  letter-spacing: -0.02em;
  margin: 0 0 4px;
}

.screen-desc {
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
  margin: 0;
}

.screen-tip {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

/* 算子矩阵 3×2 网格 */
.tools-matrix {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--mf-space-5);
}

.tool-card {
  position: relative;
  background: color-mix(in srgb, var(--mf-bg-surface) 45%, transparent);
  border: 1px solid color-mix(in srgb, var(--mf-border) 35%, transparent);
  border-radius: var(--mf-radius-xl);
  padding: var(--mf-space-5);
  display: flex;
  align-items: center;
  gap: var(--mf-space-4);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  cursor: pointer;
  transition: all var(--mf-duration-fast) var(--mf-ease-out);
  overflow: hidden;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.02);
}

.tool-glow-line {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2.5px;
  opacity: 0;
  transition: opacity var(--mf-duration-fast) ease;
}

.tool-card:hover .tool-glow-line {
  opacity: 1;
}

.tool-card:hover {
  border-color: var(--mf-border-strong);
  transform: translateY(-3px);
  box-shadow: 0 14px 30px rgba(0, 0, 0, 0.06);
}

.tool-icon-box {
  width: 48px;
  height: 48px;
  border-radius: var(--mf-radius-lg);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: transform var(--mf-duration-fast) var(--mf-ease-spring);
}

.tool-card:hover .tool-icon-box {
  transform: scale(1.08) rotate(3deg);
}

.tool-content {
  flex: 1;
  min-width: 0;
}

.tool-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
}

.tool-title {
  margin: 0;
  font-size: 16px;
  font-weight: var(--mf-weight-bold);
  color: var(--mf-text-primary);
}

.tool-desc {
  margin: 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
  line-height: 1.5;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.tool-badge {
  font-size: 11px;
  font-weight: var(--mf-weight-semibold);
  padding: 2px 7px;
  border-radius: var(--mf-radius-pill);
}

.badge-primary { background: rgba(59, 130, 246, 0.12); color: #3b82f6; }
.badge-purple { background: rgba(139, 92, 246, 0.12); color: #8b5cf6; }
.badge-amber { background: rgba(245, 158, 11, 0.12); color: #f59e0b; }
.badge-cyan { background: rgba(6, 182, 212, 0.12); color: #06b6d4; }
.badge-rose { background: rgba(244, 63, 94, 0.12); color: #f43f5e; }
.badge-emerald { background: rgba(16, 185, 129, 0.12); color: #10b981; }

.tool-arrow {
  color: var(--mf-text-tertiary);
  flex-shrink: 0;
  transition: all var(--mf-duration-fast) var(--mf-ease-out);
}

.tool-card:hover .tool-arrow {
  color: var(--mf-primary);
  transform: translateX(3px);
}

/* 底部全流程闭环指引条 */
.toolkit-bottom-bar {
  margin-top: var(--mf-space-6);
  padding: 16px 22px;
  border-radius: var(--mf-radius-xl);
  background: color-mix(in srgb, var(--mf-bg-surface) 40%, transparent);
  border: 1px solid color-mix(in srgb, var(--mf-border) 35%, transparent);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.02);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.bar-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.bar-pulse {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #10b981;
  box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.5);
  animation: pulse-green 2s infinite ease-out;
}

@keyframes pulse-green {
  0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.6); }
  70% { box-shadow: 0 0 0 8px transparent; }
  100% { box-shadow: 0 0 0 0 transparent; }
}

.bar-text {
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
  font-weight: var(--mf-weight-medium);
}

.back-to-hero-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: var(--mf-radius-md);
  background: var(--mf-bg-subtle);
  border: 1px solid var(--mf-border-subtle);
  color: var(--mf-text-primary);
  font-size: var(--mf-font-xs);
  font-weight: var(--mf-weight-semibold);
  cursor: pointer;
  transition: all var(--mf-duration-fast) ease;
}

.back-to-hero-btn:hover {
  background: var(--mf-glass-tint);
  border-color: var(--mf-border-strong);
  color: var(--mf-primary);
}

@media (max-width: 1024px) {
  .tools-matrix {
    grid-template-columns: 1fr;
  }
}
</style>
