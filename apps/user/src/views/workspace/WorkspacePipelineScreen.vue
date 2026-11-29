<script setup lang="ts">
import { ArrowRight, Briefcase, Document, Microphone } from '@element-plus/icons-vue'
import { computed } from 'vue'
import { useRouter } from 'vue-router'

const props = defineProps<{
  stats: {
    resumeCount: number
    totalTracked: number
    appliedCount: number
    interviewingCount: number
    offerCount: number
    upcomingScheduleCount: number
    weakCount: number
    averageScore: number | null
  }
}>()

const router = useRouter()

/** 当前最该推进的一步：没简历先补简历，没投递先投递，其余默认练面试 */
const primaryStage = computed<'resume' | 'job' | 'interview'>(() => {
  if (props.stats.resumeCount === 0) return 'resume'
  if (props.stats.totalTracked === 0 || props.stats.appliedCount === 0) return 'job'
  return 'interview'
})
</script>

<template>
  <div class="pipeline-screen">
    <header class="section-head">
      <h2 class="section-title">从简历到 Offer，一条线走完</h2>
      <p class="section-sub">每一步的数字都来自你真实的简历、职位和面试记录，不用另外维护。</p>
    </header>

    <div class="pipeline-grid">
      <div
        class="pipeline-step"
        :class="{ 'pipeline-step--primary': primaryStage === 'resume' }"
        @click="router.push('/resumes')"
      >
        <div class="step-top">
          <span class="step-label">01 / 简历</span>
          <span v-if="primaryStage === 'resume'" class="step-flag">当前推进</span>
          <el-icon class="step-icon"><Document /></el-icon>
        </div>

        <div class="step-main">
          <div class="step-value">
            {{ props.stats.resumeCount }}
            <span>份</span>
          </div>
          <p class="step-desc">上传、解析与 AI 精修</p>
        </div>

        <ul class="step-points">
          <li>上传解析</li>
          <li>AI 精修</li>
          <li>PDF 导出</li>
        </ul>

        <span class="step-link">
          进入简历
          <el-icon><ArrowRight /></el-icon>
        </span>
      </div>

      <div
        class="pipeline-step"
        :class="{ 'pipeline-step--primary': primaryStage === 'job' }"
        @click="router.push('/jobs?view=kanban')"
      >
        <div class="step-top">
          <span class="step-label">02 / 投递</span>
          <span v-if="primaryStage === 'job'" class="step-flag">当前推进</span>
          <el-icon class="step-icon"><Briefcase /></el-icon>
        </div>

        <div class="step-main">
          <div class="step-value">
            {{ props.stats.appliedCount }}
            <span>个投递中</span>
          </div>
          <p class="step-desc">职位分析、跟进与日程</p>
        </div>

        <ul class="step-points">
          <li>职位分析</li>
          <li>看板跟进</li>
          <li>日程提醒</li>
        </ul>

        <p class="step-meta">
          共 {{ props.stats.totalTracked }} 个追踪职位 · {{ props.stats.upcomingScheduleCount }} 场面试安排
        </p>

        <span class="step-link">
          进入看板
          <el-icon><ArrowRight /></el-icon>
        </span>
      </div>

      <div
        class="pipeline-step"
        :class="{ 'pipeline-step--primary': primaryStage === 'interview' }"
        @click="router.push('/interviews')"
      >
        <div class="step-top">
          <span class="step-label">03 / 面试</span>
          <span v-if="primaryStage === 'interview'" class="step-flag">当前推进</span>
          <el-icon class="step-icon"><Microphone /></el-icon>
        </div>

        <div class="step-main">
          <div class="step-value">
            {{ props.stats.weakCount }}
            <span>道错题待重练</span>
          </div>
          <p class="step-desc">模拟面试、报告与复盘</p>
        </div>

        <ul class="step-points">
          <li>模拟面试</li>
          <li>错题重练</li>
          <li>复盘报告</li>
        </ul>

        <p class="step-meta">
          模拟面试均分 {{ props.stats.averageScore ?? '—' }}
        </p>

        <span class="step-link">
          进入面试
          <el-icon><ArrowRight /></el-icon>
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pipeline-screen {
  display: flex;
  flex-direction: column;
  width: 100%;
}

.section-head {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: clamp(28px, 4.4vh, 48px);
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

.pipeline-grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  align-items: stretch;
}

/* 三段流程：主推进步骤 6 列，其余各 3 列 */
.pipeline-step {
  display: flex;
  flex-direction: column;
  gap: 14px;
  grid-column: span 3;
  min-height: clamp(260px, 34vh, 330px);
  padding: 22px 24px 4px 0;
  cursor: pointer;
  border-top: 1px solid var(--mf-border-soft);
}

.pipeline-step--primary {
  grid-column: span 6;
  padding-right: clamp(32px, 4vw, 64px);
  border-top: 2px solid var(--mf-primary);
}

.pipeline-step + .pipeline-step {
  padding-left: clamp(20px, 2.2vw, 28px);
  border-left: 1px solid var(--mf-border-soft);
}

.step-top {
  display: flex;
  gap: 8px;
  align-items: center;
}

.step-label {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px;
  font-weight: var(--mf-weight-medium);
  letter-spacing: 0.04em;
  color: var(--mf-text-tertiary);
}

.step-flag {
  padding: 2px 8px;
  font-size: 10.5px;
  font-weight: var(--mf-weight-medium);
  color: var(--mf-primary-text);
  background: var(--mf-primary-subtle);
  border-radius: var(--mf-radius-pill);
}

.step-icon {
  margin-left: 2px;
  font-size: 18px;
  color: var(--mf-text-tertiary);
  transition: color var(--mf-duration-fast) var(--mf-ease-out);
}

.pipeline-step:hover .step-icon,
.pipeline-step:hover .step-link {
  color: var(--mf-primary-text);
}

.step-main {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.step-value {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: clamp(32px, 3vw, 38px);
  font-weight: var(--mf-weight-bold);
  line-height: 1.05;
  color: var(--mf-text-primary);
}

.pipeline-step--primary .step-value {
  font-size: clamp(48px, 5vw, 60px);
}

.step-value span {
  margin-left: 6px;
  font-family: inherit;
  font-size: 12px;
  font-weight: var(--mf-weight-normal);
  color: var(--mf-text-tertiary);
}

.step-desc {
  margin: 0;
  font-size: var(--mf-font-xs);
  line-height: 1.5;
  color: var(--mf-text-secondary);
}

.step-points {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 16px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.step-points li {
  font-size: 12.5px;
  color: var(--mf-text-secondary);
}

.step-points li::before {
  display: inline-block;
  width: 4px;
  height: 4px;
  margin-right: 7px;
  vertical-align: middle;
  content: '';
  background: color-mix(in srgb, var(--mf-text-tertiary) 60%, transparent);
  border-radius: 50%;
}

.step-meta {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--mf-text-tertiary);
}

.step-link {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  margin-top: auto;
  padding-top: 6px;
  font-size: var(--mf-font-xs);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-secondary);
  transition: color var(--mf-duration-fast) var(--mf-ease-out);
}

.step-link .el-icon {
  transition: transform var(--mf-duration-fast) var(--mf-ease-out);
}

.pipeline-step:hover .step-link .el-icon {
  transform: translateX(3px);
}

@media (max-width: 900px) {
  .pipeline-grid {
    grid-template-columns: 1fr;
  }

  .pipeline-step,
  .pipeline-step--primary {
    grid-column: span 1;
    min-height: 0;
    padding: 20px 0;
    border-left: none;
  }

  .pipeline-step + .pipeline-step {
    padding-left: 0;
  }

  .pipeline-step--primary .step-value {
    font-size: 44px;
  }
}
</style>
