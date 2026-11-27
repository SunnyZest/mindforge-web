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
    desc: '逐段改写建议 · STAR 法则改写 · PDF 导出',
    icon: EditPen,
    route: '/resumes',
    color: '#3b82f6',
  },
  {
    id: 'job-match',
    title: '岗位精准匹配',
    tag: '推荐',
    tagType: 'purple',
    desc: '技能匹配分析 · 五类差距诊断',
    icon: Aim,
    route: '/jobs?view=grid',
    color: '#8b5cf6',
  },
  {
    id: 'interview-sim',
    title: '实战模拟面试',
    tag: '核心',
    tagType: 'amber',
    desc: '结合真题出题 · 多轮深度追问 · 五项能力评分',
    icon: Microphone,
    route: '/interviews',
    color: '#f59e0b',
  },
  {
    id: 'calendar-ocr',
    title: '邀约截图识别',
    tag: '特色',
    tagType: 'cyan',
    desc: '自动识别截图中的面试时间、地点并加入日程',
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
    title: '求职助手问答',
    tag: '智能',
    tagType: 'emerald',
    desc: '自动调用看板、简历、错题本等工具，结合你的资料回答',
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
        <div class="screen-tag">03 · 常用工具</div>
        <h2 class="screen-title">常用工具快捷入口</h2>
      </div>
    </div>

    <!-- 工具网格 3×2 -->
    <div class="tools-matrix">
      <div
        v-for="(tool, idx) in TOOLS"
        :key="tool.id"
        v-reveal="{ delay: (idx % 3) * 80, beam: true }"
        class="tool-card"
        @click="navigateTo(tool.route)"
      >
        <div
          class="tool-icon-box"
          :style="{ color: tool.color }"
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

    <!-- 返回顶部 -->
    <div v-reveal="{ delay: 320, duration: 750 }" class="toolkit-bottom">
      <button type="button" class="back-to-hero-btn" @click="emit('navigate', 0)">
        <el-icon><Top /></el-icon>
        <span>返回顶部总览</span>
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
  margin-bottom: 8px;
  color: #8b5cf6;
}

.screen-title {
  font-size: clamp(24px, 2.8vw, 32px);
  font-weight: var(--mf-weight-bold);
  color: var(--mf-text-primary);
  letter-spacing: -0.02em;
  margin: 0 0 4px;
}

/* 工具网格 3×2：无卡片，仅用分隔线和留白 */
.tools-matrix {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0 var(--mf-space-6);
}

.tool-card {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--mf-space-4);
  padding: var(--mf-space-5) 0;
  border-top: 1px solid var(--mf-border-soft);
  cursor: pointer;
  transition: color var(--mf-duration-fast) var(--mf-ease-out);
}

.tool-card:hover .tool-title {
  color: var(--mf-primary);
}

.tool-icon-box {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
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
}

.badge-primary { color: #3b82f6; }
.badge-purple { color: #8b5cf6; }
.badge-amber { color: #f59e0b; }
.badge-cyan { color: #06b6d4; }
.badge-rose { color: #f43f5e; }
.badge-emerald { color: #10b981; }

.tool-arrow {
  color: var(--mf-text-tertiary);
  flex-shrink: 0;
  transition: all var(--mf-duration-fast) var(--mf-ease-out);
}

.tool-card:hover .tool-arrow {
  color: var(--mf-primary);
  transform: translateX(3px);
}

/* 返回顶部：右上角纯文本入口 */
.toolkit-bottom {
  display: flex;
  justify-content: flex-end;
  margin-top: var(--mf-space-5);
  padding-top: var(--mf-space-4);
  border-top: 1px solid var(--mf-border-soft);
}

.back-to-hero-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0;
  color: var(--mf-text-tertiary);
  font-size: var(--mf-font-xs);
  cursor: pointer;
  background: none;
  border: none;
  transition: color var(--mf-duration-fast) ease;
}

.back-to-hero-btn:hover {
  color: var(--mf-primary);
}

@media (max-width: 1024px) {
  .tools-matrix {
    grid-template-columns: 1fr;
  }
}
</style>
