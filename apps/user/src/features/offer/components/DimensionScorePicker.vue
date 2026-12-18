<script setup lang="ts">
import { computed, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    modelValue: number
    label: string
    hint?: string
    dimensionKey?: string
    min?: number
    max?: number
  }>(),
  {
    hint: '',
    dimensionKey: '',
    min: 1,
    max: 10,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: number]
}>()

const hoveredScore = ref<number | null>(null)

const currentScore = computed(() => {
  const val = Number(props.modelValue)
  if (isNaN(val)) return 5
  return Math.min(Math.max(val, props.min), props.max)
})

const scoreOptions = computed(() => {
  const list: number[] = []
  for (let i = props.min; i <= props.max; i++) {
    list.push(i)
  }
  return list
})

const activeScore = computed(() => hoveredScore.value ?? currentScore.value)

function setScore(score: number): void {
  const clamped = Math.min(Math.max(score, props.min), props.max)
  emit('update:modelValue', clamped)
}

function step(delta: number): void {
  setScore(currentScore.value + delta)
}

const LEVEL_TEXTS: Record<string, Record<number, string>> = {
  salaryScore: {
    1: '很不满意',
    2: '严重偏低',
    3: '略低',
    4: '勉强接受',
    5: '符合预期',
    6: '还不错',
    7: '比较满意',
    8: '非常满意',
    9: '极具吸引力',
    10: '无可挑剔',
  },
  techScore: {
    1: '陈旧落后',
    2: '技术停滞',
    3: '老旧项目',
    4: '常规维护',
    5: '主流技术栈',
    6: '有技术积累',
    7: '技术栈先进',
    8: '能涨硬本事',
    9: '技术前沿',
    10: '核心架构/天花板',
  },
  brandScore: {
    1: '缺乏知名度',
    2: '品牌微弱',
    3: '初创公司',
    4: '腰部中小厂',
    5: '稳健中厂',
    6: '业内小有名气',
    7: '知名品牌',
    8: '行业头部',
    9: '顶级大厂',
    10: '王牌背书',
  },
  wlbScore: {
    1: '极度高压/007',
    2: '严重加班/996',
    3: '经常加班',
    4: '偶尔加长班',
    5: '正常强度',
    6: '偶尔加班',
    7: '作息规律',
    8: '健康双休',
    9: '轻松弹性',
    10: '神仙作息/不加班',
  },
  commuteScore: {
    1: '单程 > 2小时',
    2: '单程 1.5~2小时',
    3: '单程 75~90分钟',
    4: '单程 60~75分钟',
    5: '单程 45~60分钟',
    6: '单程 35~45分钟',
    7: '单程 25~35分钟',
    8: '单程 15~25分钟',
    9: '单程 10~15分钟',
    10: '步行/10分钟内',
  },
}

const DEFAULT_LEVEL_TEXTS: Record<number, string> = {
  1: '极低',
  2: '很低',
  3: '偏低',
  4: '较低',
  5: '一般',
  6: '适中',
  7: '较好',
  8: '良好',
  9: '优秀',
  10: '极佳',
}

const levelText = computed(() => {
  const map = props.dimensionKey ? LEVEL_TEXTS[props.dimensionKey] : null
  return map?.[activeScore.value] ?? DEFAULT_LEVEL_TEXTS[activeScore.value] ?? ''
})

const toneClass = computed(() => {
  const s = activeScore.value
  if (s <= 3) return 'tone--danger'
  if (s <= 5) return 'tone--warning'
  if (s <= 7) return 'tone--primary'
  return 'tone--success'
})
</script>

<template>
  <div class="score-picker">
    <div class="score-picker__head">
      <div class="score-picker__meta">
        <span class="score-picker__label">{{ label }}</span>
        <span v-if="hint" class="score-picker__hint">{{ hint }}</span>
      </div>
      <div class="score-picker__badge" :class="toneClass">
        <span class="score-picker__val">{{ activeScore }} 分</span>
        <span v-if="levelText" class="score-picker__sep">·</span>
        <span v-if="levelText" class="score-picker__desc">{{ levelText }}</span>
      </div>
    </div>

    <div class="score-picker__controls">
      <button
        type="button"
        class="stepper-btn stepper-btn--prev"
        :disabled="currentScore <= min"
        title="减 1 分"
        aria-label="减少 1 分"
        @click="step(-1)"
      >
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </button>

      <div
        class="score-track"
        :style="{ gridTemplateColumns: `repeat(${scoreOptions.length}, 1fr)` }"
        role="radiogroup"
        :aria-label="`${label}评分`"
      >
        <button
          v-for="val in scoreOptions"
          :key="val"
          type="button"
          class="score-pill"
          :class="{
            'score-pill--active': currentScore === val,
            'score-pill--passed': val <= currentScore,
            'score-pill--preview': hoveredScore !== null && val <= hoveredScore,
          }"
          role="radio"
          :aria-checked="currentScore === val"
          :aria-label="`${val} 分`"
          @click="setScore(val)"
          @mouseenter="hoveredScore = val"
          @mouseleave="hoveredScore = null"
          @keydown.left.prevent="step(-1)"
          @keydown.down.prevent="step(-1)"
          @keydown.right.prevent="step(1)"
          @keydown.up.prevent="step(1)"
        >
          <span class="score-pill__num">{{ val }}</span>
        </button>
      </div>

      <button
        type="button"
        class="stepper-btn stepper-btn--next"
        :disabled="currentScore >= max"
        title="加 1 分"
        aria-label="增加 1 分"
        @click="step(1)"
      >
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </button>
    </div>
  </div>
</template>

<style scoped>
.score-picker {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-2, 8px);
  padding: 10px 14px;
  background-color: var(--mf-bg-subtle, rgba(0, 0, 0, 0.02));
  border: 1px solid var(--mf-border-soft, rgba(0, 0, 0, 0.06));
  border-radius: var(--mf-radius-md, 12px);
  transition:
    border-color var(--mf-duration-fast, 150ms) var(--mf-ease-out, ease-out),
    background-color var(--mf-duration-fast, 150ms) var(--mf-ease-out, ease-out);
}

.score-picker:hover {
  background-color: var(--mf-bg-hover, rgba(0, 0, 0, 0.035));
  border-color: var(--mf-border, rgba(0, 0, 0, 0.12));
}

.score-picker__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.score-picker__meta {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
  flex-wrap: wrap;
}

.score-picker__label {
  font-size: var(--mf-font-sm, 13px);
  font-weight: var(--mf-weight-medium, 500);
  color: var(--mf-text-primary, #111827);
  white-space: nowrap;
}

.score-picker__hint {
  font-size: var(--mf-font-xs, 12px);
  color: var(--mf-text-tertiary, #888);
  white-space: normal;
  line-height: 1.4;
}

/* 状态 Badge */
.score-picker__badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 10px;
  font-size: var(--mf-font-xs, 12px);
  font-weight: var(--mf-weight-medium, 500);
  border-radius: var(--mf-radius-pill, 999px);
  transition: all var(--mf-duration-fast, 150ms) var(--mf-ease-out, ease-out);
  white-space: nowrap;
  flex-shrink: 0;
}

.score-picker__val {
  font-weight: var(--mf-weight-bold, 700);
  font-variant-numeric: tabular-nums;
}

.score-picker__sep {
  opacity: 0.6;
}

.score-picker__desc {
  font-size: 11px;
}

/* 语义状态配色，紧贴设计系统变量 */
.tone--danger {
  background-color: var(--mf-danger-subtle, rgba(239, 68, 68, 0.12));
  color: var(--mf-danger-text, #ef4444);
  border: 1px solid var(--mf-danger, rgba(239, 68, 68, 0.3));
}

.tone--warning {
  background-color: var(--mf-warning-subtle, rgba(245, 158, 11, 0.12));
  color: var(--mf-warning-text, #b45309);
  border: 1px solid var(--mf-warning, rgba(245, 158, 11, 0.3));
}

.tone--primary {
  background-color: var(--mf-primary-subtle, rgba(0, 122, 255, 0.12));
  color: var(--mf-primary-text, #007aff);
  border: 1px solid var(--mf-primary, rgba(0, 122, 255, 0.3));
}

.tone--success {
  background-color: var(--mf-success-subtle, rgba(16, 185, 129, 0.12));
  color: var(--mf-success-text, #059669);
  border: 1px solid var(--mf-success, rgba(16, 185, 129, 0.3));
}

/* 控制栏 */
.score-picker__controls {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
}

/* 步进按钮 */
.stepper-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border-radius: var(--mf-radius-sm, 6px);
  background: var(--mf-glass-tint, rgba(0, 0, 0, 0.04));
  border: 1px solid var(--mf-border-soft, rgba(0, 0, 0, 0.08));
  color: var(--mf-text-secondary, #666);
  cursor: pointer;
  transition: all var(--mf-duration-fast, 150ms) var(--mf-ease-out, ease-out);
  flex-shrink: 0;
}

.stepper-btn:hover:not(:disabled) {
  background: var(--mf-bg-hover, rgba(0, 0, 0, 0.08));
  color: var(--mf-text-primary, #000);
  border-color: var(--mf-border, rgba(0, 0, 0, 0.16));
}

.stepper-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

/* 轨道条 */
.score-track {
  display: grid;
  grid-template-columns: repeat(10, 1fr);
  gap: 3px;
  flex: 1;
  background: var(--mf-glass-tint, rgba(0, 0, 0, 0.03));
  padding: 3px;
  border-radius: var(--mf-radius-md, 8px);
  border: 1px solid var(--mf-border-soft, rgba(0, 0, 0, 0.06));
}

/* 分数单元格 */
.score-pill {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 28px;
  min-width: 0;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--mf-text-secondary, #666);
  font-size: var(--mf-font-xs, 12px);
  font-weight: var(--mf-weight-medium, 500);
  font-variant-numeric: tabular-nums;
  border-radius: 6px;
  cursor: pointer;
  transition: all var(--mf-duration-fast, 120ms) var(--mf-ease-out, ease-out);
  user-select: none;
}

.score-pill:hover {
  background: var(--mf-bg-hover);
  color: var(--mf-text-primary);
}

.score-pill--passed {
  color: var(--mf-primary-text);
  background: color-mix(in srgb, var(--mf-primary) 6%, transparent);
}

.score-pill--preview {
  background: color-mix(in srgb, var(--mf-primary) 12%, transparent) !important;
}

/* 激活状态 */
.score-pill--active {
  background: var(--mf-primary) !important;
  color: #ffffff !important;
  font-weight: var(--mf-weight-bold, 700);
  box-shadow: 0 2px 6px color-mix(in srgb, var(--mf-primary) 35%, transparent);
  transform: translateY(-1px);
}
</style>
