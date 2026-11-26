<script setup lang="ts">
import { computed } from 'vue'

/**
 * 简历优化真实进度。
 *
 * ★ 这里展示的每一段文案、阶段、百分比都来自后端 `/app/tasks/{taskId}/stream`
 *   的 `task_event` 事件，不再用前端计时器模拟思考过程。
 */
const props = defineProps<{
  elapsed: number
  stage: string
  progress: number
  logs: string[]
  estimatedSeconds: number
}>()

const STEPS = [
  { key: 'PREPARING', title: '准备资料', desc: '读取简历原文与目标岗位' },
  { key: 'OPTIMIZING', title: '生成建议', desc: 'AI 正在逐条诊断并改写' },
  { key: 'COMPLETED', title: '整理结果', desc: '校验建议并生成卡片' },
]

const activeStep = computed(() => {
  if (props.stage === 'COMPLETED') return STEPS.length
  const idx = STEPS.findIndex((s) => s.key === props.stage)
  return idx >= 0 ? idx : 0
})

const percent = computed(() => Math.min(100, Math.max(0, Math.round(props.progress || 0))))

/** 模型生成阶段耗时最长，用不确定态表示「还在推进」，避免进度条卡在 35% 看着像假死 */
const indeterminate = computed(() => props.stage === 'OPTIMIZING')

const recentLogs = computed(() => props.logs.slice(-6))
</script>

<template>
  <section class="opt-progress">
    <header class="opt-progress__head">
      <div>
        <h3 class="opt-progress__title">AI 正在优化简历</h3>
        <p class="opt-progress__sub">
          已用时 {{ elapsed }}s<template v-if="estimatedSeconds">，预计 {{ estimatedSeconds }}s 左右</template>
        </p>
      </div>
      <el-tag type="primary" effect="plain">{{ percent }}%</el-tag>
    </header>

    <el-steps :active="activeStep" finish-status="success" align-center class="opt-progress__steps">
      <el-step v-for="step in STEPS" :key="step.key" :title="step.title" :description="step.desc" />
    </el-steps>

    <el-progress
      :percentage="percent"
      :indeterminate="indeterminate"
      :duration="2"
      :show-text="false"
      :stroke-width="6"
      class="opt-progress__bar"
    />

    <ul v-if="recentLogs.length" class="opt-progress__logs">
      <li v-for="(line, i) in recentLogs" :key="`${i}-${line}`">{{ line }}</li>
    </ul>

    <p class="opt-progress__hint">
      任务在后台运行，可以先去浏览其他页面，完成后会通知你。
    </p>
  </section>
</template>

<style scoped>
.opt-progress {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-5);
  padding: var(--mf-space-5) var(--mf-space-6);
  background-color: var(--mf-glass-card);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-xl);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
}

.opt-progress__head {
  display: flex;
  gap: var(--mf-space-4);
  align-items: flex-start;
  justify-content: space-between;
}

.opt-progress__title {
  margin: 0 0 4px;
  font-size: var(--mf-font-md);
  font-weight: var(--mf-weight-semibold);
}

.opt-progress__sub {
  margin: 0;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
}

.opt-progress__steps {
  margin-top: var(--mf-space-1);
}

.opt-progress__bar {
  margin-top: calc(-1 * var(--mf-space-2));
}

.opt-progress__logs {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
}

.opt-progress__logs li {
  position: relative;
  padding-left: 14px;
  line-height: 1.6;
}

.opt-progress__logs li::before {
  position: absolute;
  top: 7px;
  left: 0;
  width: 5px;
  height: 5px;
  content: '';
  background-color: var(--mf-primary);
  border-radius: 50%;
}

.opt-progress__hint {
  margin: 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}
</style>
