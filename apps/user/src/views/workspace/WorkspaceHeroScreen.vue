<script setup lang="ts">
import { ArrowDown, ArrowRight, MagicStick, TrendCharts } from '@element-plus/icons-vue'
import { computed } from 'vue'
import { useRouter } from 'vue-router'

import type { AiEngineStatus } from '@mindforge/shared'

import AnimatedNumber from '@/components/AnimatedNumber.vue'
import { useAuthStore } from '@/stores/auth'

const props = defineProps<{
  aiStatus: AiEngineStatus | 'CHECKING'
  stats: {
    resumeCount: number
    appliedCount: number
    interviewingCount: number
    offerCount: number
    averageScore: number | null
    masteredCount: number
    upcomingScheduleCount: number
    weakCount: number
  }
}>()

const emit = defineEmits<{
  (e: 'navigate', screenIndex: number): void
}>()

const router = useRouter()
const auth = useAuthStore()

const userName = computed(() => {
  return auth.user?.nickname || auth.user?.username || '求职探索者'
})

const greeting = computed(() => {
  const hour = new Date().getHours()
  if (hour < 6) return '夜深了'
  if (hour < 9) return '早上好'
  if (hour < 12) return '上午好'
  if (hour < 14) return '中午好'
  if (hour < 18) return '下午好'
  return '晚上好'
})

const AI_STATUS_META: Record<AiEngineStatus | 'CHECKING', { tone: string; label: string }> = {
  CHECKING: { tone: 'neutral', label: '正在检测 AI 服务…' },
  READY: { tone: 'success', label: 'AI 助手已就绪' },
  DEGRADED: { tone: 'warning', label: 'AI 服务尚未配置完成' },
  OFFLINE: { tone: 'danger', label: 'AI 服务暂时不可用' },
}

const currentAiMeta = computed(() => AI_STATUS_META[props.aiStatus])

/** 求职流程四步：数字全部来自首页已有统计，不新增请求 */
const progressSteps = computed(() => [
  { key: 'resume', label: '简历', count: props.stats.resumeCount, unit: '份' },
  { key: 'apply', label: '投递', count: props.stats.appliedCount, unit: '个' },
  { key: 'interview', label: '面试', count: props.stats.interviewingCount, unit: '个' },
  { key: 'offer', label: 'Offer', count: props.stats.offerCount, unit: '个' },
])

/** 当前停在哪一步，用于高亮进度节点 */
const progress = computed(() => {
  const s = props.stats
  if (s.offerCount > 0) return { index: 3, label: '已拿 Offer' }
  if (s.interviewingCount > 0) return { index: 2, label: '正在面试' }
  if (s.appliedCount > 0) return { index: 1, label: '正在投递' }
  if (s.resumeCount > 0) return { index: 0, label: '准备投递' }
  return { index: 0, label: '先准备简历' }
})

/** 首屏快捷指令：点了直接带着问题进求职助手 */
const PROMPTS = [
  { label: '优化我的简历', prompt: '帮我优化简历，重点提升项目经历的表达和量化结果。' },
  { label: '模拟一场 Java 面试', prompt: '基于我的简历和 Java 后端岗位，模拟一场技术面试。' },
  { label: '分析这个岗位 JD', prompt: '帮我分析一个岗位 JD 和我的简历匹配度，指出差距。' },
]

function onSummonAgent(prompt?: string): void {
  void router.push({
    path: '/chat',
    query: {
      agent: '1',
      ...(prompt ? { q: prompt } : {}),
    },
  })
}
</script>

<template>
  <header class="hero-screen">
    <div class="hero-screen__left">
      <div
        v-reveal="{ delay: 0, duration: 700 }"
        class="hero-status"
        :class="`hero-status--${currentAiMeta.tone}`"
      >
        <span class="hero-status__dot" />
        {{ currentAiMeta.label }}
      </div>

      <div v-reveal="{ delay: 120, duration: 750 }" class="hero-title-group">
        <h1 class="hero-title">
          <span class="mf-line-mask">
            <span class="mf-line-rise" style="--mf-rise-delay: 80ms">
              {{ greeting }}，<span class="user-gradient">{{ userName }}</span>
            </span>
          </span>
        </h1>
        <p class="hero-subtitle">
          简历、职位、面试、知识库与求职助手 —— 把求职全流程放在一个地方完成。
        </p>
      </div>

      <div v-reveal="{ delay: 220, duration: 750 }" class="hero-actions">
        <button type="button" class="btn-agent-summon" @click="onSummonAgent()">
          <el-icon class="btn-icon"><MagicStick /></el-icon>
          <span>唤起求职助手</span>
        </button>

        <button type="button" class="btn-flow" @click="emit('navigate', 2)">
          <span>查看求职全流程</span>
          <el-icon><ArrowRight /></el-icon>
        </button>
      </div>

      <div v-reveal="{ delay: 260, duration: 750 }" class="hero-prompts">
        <span class="hero-prompts__label">试试这样问</span>
        <button
          v-for="item in PROMPTS"
          :key="item.label"
          type="button"
          class="hero-prompt"
          @click="onSummonAgent(item.prompt)"
        >
          {{ item.label }}
        </button>
      </div>

      <div v-reveal="{ delay: 320, duration: 750 }" class="hero-today">
        <slot name="hero-actions" />
      </div>
    </div>

    <div v-reveal="{ delay: 240, duration: 780, beam: true }" class="hero-screen__right">
      <div class="cockpit">
        <div class="progress">
          <div class="progress-head">
            <span class="progress-title">求职进展</span>
            <span class="progress-badge">{{ progress.label }}</span>
          </div>

          <div class="progress-track">
            <div
              v-for="(step, index) in progressSteps"
              :key="step.key"
              class="progress-step"
              :class="{
                'is-done': index < progress.index,
                'is-current': index === progress.index,
              }"
            >
              <div class="progress-node">
                <span class="progress-dot" />
                <span v-if="index < progressSteps.length - 1" class="progress-line" />
              </div>
              <span class="progress-label">{{ step.label }}</span>
              <span class="progress-count">
                {{ step.count }}<i>{{ step.unit }}</i>
              </span>
            </div>
          </div>
        </div>

        <div class="cockpit-header">
          <div class="cockpit-title">
            <el-icon><TrendCharts /></el-icon>
            <span>面试准备</span>
          </div>
        </div>

        <div class="cockpit-grid">
          <div class="cockpit-box">
            <div class="cockpit-box__val text-primary">
              <template v-if="stats.averageScore !== null">
                <AnimatedNumber :value="stats.averageScore" :decimals="1" />
                <span class="cockpit-box__unit">分</span>
              </template>
              <span v-else>—</span>
            </div>
            <div class="cockpit-box__lbl">模拟面试均分</div>
          </div>

          <div class="cockpit-box">
            <div class="cockpit-box__val text-emerald">
              <AnimatedNumber :value="stats.masteredCount" />
              <span class="cockpit-box__unit">题</span>
            </div>
            <div class="cockpit-box__lbl">已掌握高频考点</div>
          </div>

          <div class="cockpit-box">
            <div class="cockpit-box__val text-purple">
              <AnimatedNumber :value="stats.upcomingScheduleCount" />
              <span class="cockpit-box__unit">场</span>
            </div>
            <div class="cockpit-box__lbl">近期面试安排</div>
          </div>

          <div class="cockpit-box">
            <div class="cockpit-box__val text-rose">
              <AnimatedNumber :value="stats.weakCount" />
              <span class="cockpit-box__unit">题</span>
            </div>
            <div class="cockpit-box__lbl">待攻克薄弱错题</div>
          </div>
        </div>

        <p class="cockpit-note">数据来自你的简历、职位与面试记录</p>
      </div>
    </div>

    <button type="button" class="hero-scroll-cue" @click="emit('navigate', 2)">
      <span>向下 · 求职流程</span>
      <el-icon><ArrowDown /></el-icon>
    </button>
  </header>
</template>

<style scoped>
.hero-screen {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: clamp(48px, 6vw, 96px);
  align-items: center;
  width: 100%;
  box-sizing: border-box;
}

.hero-screen__left {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: clamp(20px, 2.4vh, 28px);
}

.hero-screen__right {
  position: relative;
  z-index: 1;
}

.hero-status {
  display: inline-flex;
  gap: 7px;
  align-items: center;
  font-size: 12.5px;
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-tertiary);
}

.hero-status__dot {
  width: 6px;
  height: 6px;
  background-color: currentColor;
  border-radius: 50%;
}

.hero-status--success {
  color: var(--mf-success-text);
}

.hero-status--warning {
  color: var(--mf-warning-text);
}

.hero-status--danger {
  color: var(--mf-danger-text);
}

.hero-status--neutral {
  color: var(--mf-text-tertiary);
}

.hero-title-group {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-4);
}

.hero-title {
  margin: 0;
  font-size: clamp(36px, 4.4vw, 58px);
  font-weight: var(--mf-weight-bold);
  letter-spacing: -0.035em;
  line-height: 1.1;
  color: var(--mf-text-primary);
}

.user-gradient {
  background: var(--mf-primary-gradient, linear-gradient(135deg, #0a84ff 0%, #3d9dff 100%));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  display: inline-block;
  padding-right: 2px;
}

.hero-subtitle {
  margin: 0;
  max-width: 540px;
  font-size: 15.5px;
  line-height: 1.75;
  color: var(--mf-text-secondary);
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-6);
  align-items: center;
}

.btn-agent-summon {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 13px 24px;
  font-size: 14px;
  font-weight: var(--mf-weight-semibold);
  color: #fff;
  cursor: pointer;
  background: var(--mf-primary);
  border: none;
  border-radius: 10px;
  transition:
    background-color var(--mf-duration-fast) var(--mf-ease-out),
    transform var(--mf-duration-fast) var(--mf-ease-out);
}

.btn-agent-summon:hover {
  background: var(--mf-primary-hover);
  transform: translateY(-1px);
}

.btn-icon {
  font-size: 16px;
}

.btn-flow {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 0;
  font-size: 14px;
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-secondary);
  cursor: pointer;
  background: none;
  border: none;
  transition: color var(--mf-duration-fast) var(--mf-ease-out);
}

.btn-flow:hover {
  color: var(--mf-primary-text);
}

/* 首屏快捷指令：让用户一眼看到 AI 能帮什么 */
.hero-prompts {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}

.hero-prompts__label {
  margin-right: 2px;
  font-size: 11.5px;
  color: var(--mf-text-tertiary);
}

.hero-prompt {
  padding: 5px 10px;
  font-size: 12px;
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-secondary);
  cursor: pointer;
  background: transparent;
  border: 1px solid var(--mf-border-soft);
  border-radius: var(--mf-radius-pill);
  transition:
    background-color var(--mf-duration-fast) var(--mf-ease-out),
    border-color var(--mf-duration-fast) var(--mf-ease-out),
    color var(--mf-duration-fast) var(--mf-ease-out);
}

.hero-prompt:hover {
  color: var(--mf-primary-text);
  background: var(--mf-primary-subtle);
  border-color: color-mix(in srgb, var(--mf-primary) 25%, transparent);
}

.hero-today {
  max-width: 520px;
  padding-top: var(--mf-space-2);
}

/* 右侧实力数据：一列细线分隔，和首屏大标题形成主次 */
.cockpit {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-4);
  padding-left: clamp(0px, 2.4vw, 32px);
  border-left: 1px solid var(--mf-border-soft);
}

/* 求职进展：四步进度 + 当前阶段 */
.progress {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.progress-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.progress-title {
  font-size: var(--mf-font-xs);
  font-weight: var(--mf-weight-medium);
  letter-spacing: 0.06em;
  color: var(--mf-text-tertiary);
}

.progress-badge {
  padding: 2px 8px;
  font-size: 11px;
  font-weight: var(--mf-weight-medium);
  color: var(--mf-primary-text);
  background: var(--mf-primary-subtle);
  border-radius: var(--mf-radius-pill);
}

.progress-track {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.progress-step {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.progress-node {
  display: flex;
  align-items: center;
  height: 10px;
}

.progress-dot {
  flex: none;
  width: 9px;
  height: 9px;
  background: var(--mf-bg-surface);
  border: 1px solid var(--mf-border-strong);
  border-radius: 50%;
  transition:
    background-color 0.3s ease,
    border-color 0.3s ease,
    box-shadow 0.3s ease;
}

.progress-line {
  flex: 1;
  height: 1px;
  margin-left: 6px;
  background: var(--mf-border-soft);
}

.progress-step.is-done .progress-dot {
  background: var(--mf-primary);
  border-color: var(--mf-primary);
}

.progress-step.is-done .progress-line {
  background: var(--mf-primary);
}

.progress-step.is-current .progress-dot {
  background: var(--mf-primary);
  border-color: var(--mf-primary);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--mf-primary) 16%, transparent);
}

.progress-label {
  font-size: 11.5px;
  color: var(--mf-text-tertiary);
}

.progress-step.is-current .progress-label {
  font-weight: var(--mf-weight-semibold);
  color: var(--mf-primary-text);
}

.progress-count {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 17px;
  font-weight: var(--mf-weight-bold);
  line-height: 1.1;
  color: var(--mf-text-primary);
}

.progress-step:not(.is-current):not(.is-done) .progress-count {
  color: var(--mf-text-tertiary);
}

.progress-step.is-current .progress-count {
  color: var(--mf-primary-text);
}

.progress-count i {
  margin-left: 2px;
  font-family: inherit;
  font-size: 10px;
  font-style: normal;
  font-weight: var(--mf-weight-normal);
  color: var(--mf-text-tertiary);
}

.cockpit-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.cockpit-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--mf-font-xs);
  font-weight: var(--mf-weight-medium);
  letter-spacing: 0.06em;
  color: var(--mf-text-tertiary);
}

.cockpit-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  border-top: 1px solid var(--mf-border-soft);
}

.cockpit-box {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: clamp(12px, 1.8vh, 18px) 0 clamp(12px, 1.8vh, 18px) clamp(16px, 2vw, 24px);
  border-left: 1px solid var(--mf-border-soft);
}

.cockpit-box:nth-child(odd) {
  padding-left: 0;
  border-left: none;
}

.cockpit-box:nth-child(n + 3) {
  border-top: 1px solid var(--mf-border-soft);
}

.cockpit-box__val {
  font-size: clamp(28px, 2.7vw, 36px);
  font-weight: var(--mf-weight-bold);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  line-height: 1.05;
}

.cockpit-box__unit {
  margin-left: 3px;
  font-size: 12px;
  font-weight: var(--mf-weight-normal);
  color: var(--mf-text-tertiary);
}

.cockpit-box__lbl {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
}

.cockpit-note {
  margin: 0;
  font-size: 11px;
  color: var(--mf-text-tertiary);
}

.text-primary {
  color: var(--mf-primary);
}
.text-emerald {
  color: var(--mf-success);
}
.text-purple {
  color: var(--mf-ai);
}
.text-rose {
  color: var(--mf-danger);
}

.hero-scroll-cue {
  position: absolute;
  bottom: -32px;
  left: 0;
  display: inline-flex;
  gap: 6px;
  align-items: center;
  padding: 0;
  font-size: 11.5px;
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-tertiary);
  cursor: pointer;
  background: none;
  border: none;
  transition: color var(--mf-duration-fast) var(--mf-ease-out);
}

.hero-scroll-cue:hover {
  color: var(--mf-primary-text);
}

.hero-scroll-cue .el-icon {
  animation: hero-cue-bounce 2.2s ease-in-out infinite;
}

@keyframes hero-cue-bounce {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(3px);
  }
}

@media (max-width: 900px) {
  .hero-screen {
    gap: 40px;
  }

  .cockpit {
    padding-left: 0;
    border-left: none;
  }
}

@media (max-width: 760px) {
  .hero-screen {
    grid-template-columns: 1fr;
    gap: var(--mf-space-6);
  }

  .hero-screen__left {
    gap: var(--mf-space-5);
  }

  .hero-title {
    font-size: clamp(32px, 8.4vw, 42px);
  }

  .hero-scroll-cue {
    display: none;
  }
}
</style>
