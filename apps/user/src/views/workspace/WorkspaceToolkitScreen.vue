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
    <div class="screen-meta ws-reveal ws-delay-1">
      <div>
        <div class="screen-tag">Bento Toolkit</div>
        <h2 class="screen-title">高频 AI 算子快捷舱</h2>
        <p class="screen-desc">
          常用核心功能一触即发，无需层层翻找，精准解决当前求职痛点
        </p>
      </div>
      <div class="screen-tip">
        <span>屏幕 04 / 04</span>
      </div>
    </div>

    <!-- 算子矩阵 3×2 网格 -->
    <div class="tools-matrix">
      <div
        v-for="(tool, idx) in TOOLS"
        :key="tool.id"
        class="tool-card ws-reveal"
        :class="`ws-delay-${(idx % 4) + 2}`"
        @click="navigateTo(tool.route)"
      >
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
    <div class="toolkit-bottom-bar ws-reveal ws-delay-4">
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
  max-width: 1320px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

/* 屏头 */
.screen-meta {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 24px;
}

.screen-tag {
  display: inline-flex;
  align-items: center;
  font-family: var(--font-mono, monospace);
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  padding: 4px 10px;
  border-radius: 9999px;
  margin-bottom: 8px;
  background: rgba(139, 92, 246, 0.12);
  border: 1px solid rgba(139, 92, 246, 0.28);
  color: #8b5cf6;
}

.screen-title {
  font-size: 26px;
  font-weight: 800;
  color: var(--el-text-color-primary, #1e293b);
  letter-spacing: -0.02em;
  margin: 0 0 6px;
}

.screen-desc {
  font-size: 13.5px;
  color: var(--el-text-color-secondary, #64748b);
  margin: 0;
}

.screen-tip {
  font-family: var(--font-mono, monospace);
  font-size: 12px;
  font-weight: 600;
  color: var(--el-text-color-placeholder, #94a3b8);
  padding: 6px 12px;
  border-radius: 8px;
  background: var(--el-fill-color-lighter, rgba(255, 255, 255, 0.04));
  border: 1px solid var(--el-border-color-lighter, rgba(255, 255, 255, 0.08));
}

/* 算子矩阵 3×2 网格 */
.tools-matrix {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
}

.tool-card {
  background: var(--el-bg-color-overlay, #ffffff);
  border: 1px solid var(--el-border-color-lighter, #e2e8f0);
  border-radius: 16px;
  padding: 22px;
  display: flex;
  align-items: flex-start;
  gap: 16px;
  cursor: pointer;
  position: relative;
  transition: all 0.28s cubic-bezier(0.16, 1, 0.3, 1);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.03);
}

.tool-card:hover {
  transform: translateY(-4px);
  border-color: var(--el-color-primary, #3b82f6);
  box-shadow: 0 16px 32px rgba(59, 130, 246, 0.1);
}

.tool-card:hover .tool-arrow {
  color: var(--el-color-primary, #3b82f6);
  transform: translateX(4px);
}

.tool-icon-box {
  width: 46px;
  height: 46px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: transform 0.25s ease;
}

.tool-card:hover .tool-icon-box {
  transform: scale(1.08);
}

.tool-content {
  flex: 1;
  min-width: 0;
}

.tool-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.tool-title {
  font-size: 15.5px;
  font-weight: 700;
  color: var(--el-text-color-primary, #1e293b);
  margin: 0;
}

.tool-badge {
  font-size: 11px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 6px;
  letter-spacing: 0.02em;
}

.badge-primary {
  background: rgba(59, 130, 246, 0.12);
  color: #3b82f6;
}

.badge-purple {
  background: rgba(139, 92, 246, 0.12);
  color: #8b5cf6;
}

.badge-amber {
  background: rgba(245, 158, 11, 0.12);
  color: #f59e0b;
}

.badge-cyan {
  background: rgba(6, 182, 212, 0.12);
  color: #06b6d4;
}

.badge-rose {
  background: rgba(244, 63, 94, 0.12);
  color: #f43f5e;
}

.badge-emerald {
  background: rgba(16, 185, 129, 0.12);
  color: #10b981;
}

.tool-desc {
  font-size: 13px;
  color: var(--el-text-color-secondary, #64748b);
  line-height: 1.5;
  margin: 0;
}

.tool-arrow {
  color: var(--el-text-color-placeholder, #94a3b8);
  margin-top: 4px;
  display: flex;
  align-items: center;
  transition: all 0.25s ease;
}

/* 底部状态条 */
.toolkit-bottom-bar {
  margin-top: 24px;
  padding: 14px 20px;
  border-radius: 12px;
  background: var(--el-fill-color-lighter, rgba(255, 255, 255, 0.04));
  border: 1px dashed var(--el-border-color, rgba(255, 255, 255, 0.1));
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
  box-shadow: 0 0 10px #10b981;
  animation: bar-pulse 2s infinite ease-in-out;
}

@keyframes bar-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.4; transform: scale(0.85); }
}

.bar-text {
  font-size: 13px;
  font-weight: 500;
  color: var(--el-text-color-secondary, #64748b);
}

.back-to-hero-btn {
  background: none;
  border: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  color: var(--el-color-primary, #3b82f6);
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 6px;
  transition: background 0.2s;
}

.back-to-hero-btn:hover {
  background: rgba(59, 130, 246, 0.1);
}

@media (max-width: 1024px) {
  .tools-matrix {
    grid-template-columns: 1fr;
  }
}
</style>
