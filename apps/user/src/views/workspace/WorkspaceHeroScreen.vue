<script setup lang="ts">
import { ArrowRight, MagicStick, TrendCharts } from '@element-plus/icons-vue'
import { computed } from 'vue'
import { useRouter } from 'vue-router'

import type { AiEngineStatus } from '@mindforge/shared'

import AnimatedNumber from '@/components/AnimatedNumber.vue'
import { useAuthStore } from '@/stores/auth'

const props = defineProps<{
  aiStatus: AiEngineStatus | 'CHECKING'
  stats: {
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
      <!-- 引擎状态胶囊 -->
      <div v-reveal="{ delay: 0, duration: 700 }" class="hero-badge-row">
        <div class="pulse-badge" :class="`pulse-badge--${currentAiMeta.tone}`">
          <span class="pulse-dot" />
          {{ currentAiMeta.label }}
        </div>
      </div>

      <!-- 主标题区 -->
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

      <!-- 行动呼吁按钮组 -->
      <div v-reveal="{ delay: 220, duration: 750 }" class="hero-actions">
        <button type="button" class="btn-agent-summon" @click="onSummonAgent()">
          <el-icon class="btn-icon"><MagicStick /></el-icon>
          <span>唤起求职助手</span>
        </button>

        <button type="button" class="btn-flow" @click="emit('navigate', 1)">
          <span>查看求职全流程</span>
          <el-icon><ArrowRight /></el-icon>
        </button>
      </div>

      <!-- 今日行动：直接占掉原来静态推荐气泡的位置 -->
      <slot name="hero-actions" />
    </div>

    <!-- 右侧：备战实力数据 -->
    <div v-reveal="{ delay: 240, duration: 780, beam: true }" class="hero-screen__right">
      <div class="cockpit">
        <div class="cockpit-header">
          <div class="cockpit-title">
            <el-icon><TrendCharts /></el-icon>
            <span>求职状态</span>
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
      </div>
    </div>
  </header>
</template>

<style scoped>
.hero-screen {
  position: relative;
  display: grid;
  grid-template-columns: 1.15fr 0.85fr;
  gap: var(--mf-space-8);
  align-items: center;
  width: 100%;
  min-height: calc(100vh - 140px);
  padding: 32px 0;
  box-sizing: border-box;
}

.hero-screen__left {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-5);
}

.hero-screen__right {
  position: relative;
  z-index: 1;
}

.hero-badge-row {
  display: flex;
  align-items: center;
}

.pulse-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  border-radius: var(--mf-radius-pill);
  font-size: var(--mf-font-xs);
  font-weight: var(--mf-weight-semibold);
  letter-spacing: 0.02em;
}

.pulse-badge--success {
  background: rgba(34, 197, 94, 0.1);
  border: 1px solid rgba(34, 197, 94, 0.28);
  color: var(--mf-success-text);
}

.pulse-badge--warning {
  background: rgba(245, 158, 11, 0.1);
  border: 1px solid rgba(245, 158, 11, 0.28);
  color: var(--mf-warning-text);
}

.pulse-badge--danger {
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.28);
  color: var(--mf-danger-text);
}

.pulse-badge--neutral {
  background: var(--mf-bg-subtle);
  border: 1px solid var(--mf-border-soft);
  color: var(--mf-text-secondary);
}

.pulse-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
  box-shadow: 0 0 0 0 currentColor;
  animation: pulse-ring 2s infinite ease-out;
}

@keyframes pulse-ring {
  0% { box-shadow: 0 0 0 0 currentColor; }
  70% { box-shadow: 0 0 0 8px transparent; }
  100% { box-shadow: 0 0 0 0 transparent; }
}

.hero-title-group {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-3);
}

.hero-title {
  margin: 0;
  font-size: clamp(32px, 3.6vw, 46px);
  font-weight: var(--mf-weight-bold);
  letter-spacing: -0.025em;
  line-height: 1.25;
  color: var(--mf-text-primary);
  padding-bottom: 4px;
}

.user-gradient {
  background: var(--mf-primary-gradient, linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  display: inline-block;
  padding-right: 2px;
}

.hero-subtitle {
  margin: 0;
  font-size: var(--mf-font-md);
  color: var(--mf-text-secondary);
  line-height: 1.6;
  max-width: 580px;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mf-space-3);
  margin-top: 4px;
}

.btn-agent-summon {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 13px 26px;
  border-radius: var(--mf-radius-md);
  background: var(--mf-primary-gradient, linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%));
  color: #fff;
  font-size: var(--mf-font-base);
  font-weight: var(--mf-weight-semibold);
  border: none;
  cursor: pointer;
  box-shadow: 0 8px 24px var(--mf-primary-glow);
  transition: all var(--mf-duration-normal) var(--mf-ease-out);
}

.btn-agent-summon:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 32px var(--mf-primary-glow);
}

.btn-icon {
  font-size: 18px;
}

.btn-flow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 13px 22px;
  border-radius: var(--mf-radius-md);
  background: color-mix(in srgb, var(--mf-bg-surface) 55%, transparent);
  border: 1px solid color-mix(in srgb, var(--mf-border) 45%, transparent);
  color: var(--mf-text-primary);
  font-size: var(--mf-font-base);
  font-weight: var(--mf-weight-medium);
  cursor: pointer;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  transition: all var(--mf-duration-fast) var(--mf-ease-out);
}

.btn-flow:hover {
  background: color-mix(in srgb, var(--mf-bg-surface) 75%, transparent);
  border-color: var(--mf-border-strong);
  transform: translateY(-2px);
}

/* 右侧实力数据：无容器，靠分隔线与字号建立层级 */
.cockpit {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-4);
}

.cockpit-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.cockpit-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: var(--mf-font-xs);
  font-weight: var(--mf-weight-medium);
  letter-spacing: 0.06em;
  color: var(--mf-text-tertiary);
}

.cockpit-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.cockpit-box {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 18px 0 18px 24px;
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
  font-size: 32px;
  font-weight: var(--mf-weight-bold);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  line-height: 1.1;
}

.cockpit-box__unit {
  margin-left: 3px;
  font-size: 13px;
  font-weight: var(--mf-weight-normal);
  color: var(--mf-text-tertiary);
}

.cockpit-box__lbl {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
}

.text-primary { color: #3b82f6; }
.text-emerald { color: #10b981; }
.text-purple { color: #8b5cf6; }
.text-rose { color: #f43f5e; }

@media (max-width: 1024px) {
  .hero-screen {
    grid-template-columns: 1fr;
    gap: var(--mf-space-6);
    padding: 32px 0 16px;
  }
}
</style>
