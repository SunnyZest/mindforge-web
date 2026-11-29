<script setup lang="ts">
import {
  Aim,
  ArrowRight,
  Calendar,
  EditPen,
  MagicStick,
  Microphone,
  TrendCharts,
} from '@element-plus/icons-vue'
import type { Component } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

interface QuickTool {
  id: string
  title: string
  desc: string
  icon: Component
  route: string
}

const TOOLS: QuickTool[] = [
  {
    id: 'resume-edit',
    title: '简历 AI 精修',
    desc: '逐段改写、STAR 表达、PDF 导出',
    icon: EditPen,
    route: '/resumes',
  },
  {
    id: 'job-match',
    title: '岗位匹配',
    desc: '技能匹配与差距诊断',
    icon: Aim,
    route: '/jobs?view=grid',
  },
  {
    id: 'interview-sim',
    title: '模拟面试',
    desc: '结合岗位出题与追问',
    icon: Microphone,
    route: '/interviews',
  },
  {
    id: 'calendar-ocr',
    title: '邀约截图识别',
    desc: '识别时间地点并加入日程',
    icon: Calendar,
    route: '/jobs?view=calendar',
  },
  {
    id: 'mistakes-train',
    title: '面试错题特训',
    desc: '低分题重练直到掌握',
    icon: TrendCharts,
    route: '/interviews?view=mistakes',
  },
  {
    id: 'agent-qa',
    title: '求职助手',
    desc: '结合你的资料回答问题',
    icon: MagicStick,
    route: '/chat?agent=1',
  },
]

function navigateTo(route: string): void {
  void router.push(route)
}
</script>

<template>
  <div class="toolkit-screen">
    <div class="toolkit-intro">
      <h2 class="section-title">常用工具</h2>
      <p class="section-sub">
        六个入口，直接到对应功能。工具会自动带上你的简历和职位数据，不用重复填写。
      </p>
    </div>

    <div class="tools-grid">
      <div
        v-for="(tool, idx) in TOOLS"
        :key="tool.id"
        v-reveal="{ delay: (idx % 2) * 60, duration: 500 }"
        class="tool-row"
        @click="navigateTo(tool.route)"
      >
        <el-icon class="tool-icon" :size="18">
          <component :is="tool.icon" />
        </el-icon>

        <div class="tool-body">
          <span class="tool-title">{{ tool.title }}</span>
          <span class="tool-desc">{{ tool.desc }}</span>
        </div>

        <el-icon class="tool-arrow"><ArrowRight /></el-icon>
      </div>
    </div>
  </div>
</template>

<style scoped>
.toolkit-screen {
  display: grid;
  grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
  gap: clamp(40px, 6vw, 96px);
  align-items: start;
  width: 100%;
}

.toolkit-intro {
  display: flex;
  flex-direction: column;
  gap: 14px;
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
  font-size: 14px;
  line-height: 1.65;
  color: var(--mf-text-secondary);
}

.tools-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 clamp(24px, 3vw, 40px);
}

.tool-row {
  display: flex;
  gap: var(--mf-space-3);
  align-items: center;
  padding: clamp(18px, 2.6vh, 26px) 0;
  cursor: pointer;
  border-top: 1px solid var(--mf-border-soft);
}

.tool-icon {
  flex: none;
  color: var(--mf-text-tertiary);
  transition: color var(--mf-duration-fast) var(--mf-ease-out);
}

.tool-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.tool-title {
  font-size: var(--mf-font-md);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-primary);
  transition: color var(--mf-duration-fast) var(--mf-ease-out);
}

.tool-desc {
  overflow: hidden;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
  white-space: nowrap;
  text-overflow: ellipsis;
}

.tool-arrow {
  flex: none;
  color: var(--mf-text-tertiary);
  transition:
    color var(--mf-duration-fast) var(--mf-ease-out),
    transform var(--mf-duration-fast) var(--mf-ease-out);
}

.tool-row:hover .tool-icon,
.tool-row:hover .tool-title {
  color: var(--mf-primary-text);
}

.tool-row:hover .tool-arrow {
  color: var(--mf-primary);
  transform: translateX(3px);
}

@media (max-width: 900px) {
  .toolkit-screen {
    grid-template-columns: 1fr;
    gap: var(--mf-space-6);
  }
}

@media (max-width: 640px) {
  .tools-grid {
    grid-template-columns: 1fr;
  }
}
</style>
