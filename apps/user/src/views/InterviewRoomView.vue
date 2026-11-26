<script setup lang="ts">
import { Back, Check, Delete } from '@element-plus/icons-vue'
import { computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AiThinkingStream from '@/components/AiThinkingStream.vue'
import {
  InterviewAnsweringPanel,
  InterviewReadyPanel,
  InterviewReportPanel,
  useInterviewSession,
} from '@/features/interview'

const route = useRoute()
const router = useRouter()
const id = computed(() => String(route.params.id))

const session = useInterviewSession()

const TYPE_TEXT: Record<string, string> = {
  TECHNICAL: '技术面',
  BEHAVIORAL: '行为面',
  MIXED: '综合面',
}

const DIFF_TEXT: Record<string, string> = {
  EASY: '简单',
  MEDIUM: '中等',
  HARD: '困难',
}

watch(id, (val) => {
  session.reset()
  if (val) void session.load(val)
})

onMounted(() => {
  if (id.value) void session.load(id.value)
})
</script>

<template>
  <div v-loading="session.loading.value" class="page">
    <header v-reveal="{ duration: 400 }" class="head">
      <el-button text :icon="Back" @click="router.push({ name: 'interviews' })">返回列表</el-button>

      <div class="head__main">
        <h1 class="head__title">{{ session.detail.value?.title ?? '模拟面试' }}</h1>
        <p class="head__meta">
          <template v-if="session.detail.value">
            {{ TYPE_TEXT[session.detail.value.interviewType] ?? session.detail.value.interviewType }} ·
            {{ DIFF_TEXT[session.detail.value.difficulty] ?? session.detail.value.difficulty }} · 官方智库真题增强
            <template v-if="session.questions.value.length">
              · 已答 {{ session.answeredCount.value }}/{{ session.questions.value.length }}
            </template>
          </template>
        </p>
      </div>

      <div class="head__actions">
        <!-- 结束按钮只在全答完时点亮 -->
        <el-button
          v-if="session.stage.value === 'answering'"
          type="primary"
          :icon="Check"
          :disabled="!session.allAnswered.value || session.finishTask.running.value"
          :loading="session.finishTask.running.value"
          @click="session.onFinish(id)"
        >
          {{
            session.finishTask.running.value
              ? `生成报告中 ${session.finishTask.elapsed.value}s`
              : '结束并生成报告'
          }}
        </el-button>
        <el-button
          text
          type="danger"
          :icon="Delete"
          @click="session.onRemove(id, () => router.replace({ name: 'interviews' }))"
        >
          删除
        </el-button>
      </div>
    </header>

    <!-- AI 深度思考推理流可视化（出题阶段） -->
    <AiThinkingStream
      v-if="session.generateTask.running.value"
      :running="session.generateTask.running.value"
      :elapsed="session.generateTask.elapsed.value"
      mode="interview_generate"
    />

    <!-- AI 深度思考推理流可视化（生成报告阶段） -->
    <AiThinkingStream
      v-else-if="session.finishTask.running.value"
      :running="session.finishTask.running.value"
      :elapsed="session.finishTask.elapsed.value"
      mode="interview_report"
    />

    <!-- 单题作答评分等待提示 -->
    <div v-else-if="session.answerTask.running.value" class="waiting">
      <span class="waiting__spinner" />
      <div>
        <p class="waiting__title">正在深度评析作答内容，已用时 {{ session.answerTask.elapsed.value }} 秒</p>
        <p class="waiting__sub">AI 面试官正在综合评分并准备下一道针对性考题，请稍候...</p>
      </div>
    </div>

    <!-- 加载失败 -->
    <section v-if="session.stage.value === 'failed'" class="pane pane--center">
      <h2 class="pane__title">加载不出来</h2>
      <p class="pane__text">这场面试可能已经被删掉了，或者网络有问题。</p>
      <div class="pane__actions">
        <el-button type="primary" @click="session.load(id)">重试</el-button>
        <el-button @click="router.push({ name: 'interviews' })">回列表</el-button>
      </div>
    </section>

    <!-- 准备中阶段（未出题或已出题待开始） -->
    <InterviewReadyPanel
      v-else-if="session.stage.value === 'empty' || session.stage.value === 'ready'"
      :stage="session.stage.value"
      :has-resume-or-job="!!session.detail.value?.resumeId || !!session.detail.value?.jobId"
      :questions="session.questions.value"
      :generating="session.generateTask.running.value"
      @generate="session.onGenerate(id)"
      @start="session.onStart(id)"
      @back-to-list="router.push({ name: 'interviews' })"
    />

    <!-- 作答进行中阶段 -->
    <InterviewAnsweringPanel
      v-else-if="session.stage.value === 'answering'"
      v-model:answer-text="session.answerText.value"
      :questions="session.questions.value"
      :cursor="session.cursor.value"
      :current="session.current.value"
      :submitting="session.answerTask.running.value"
      @select="session.goTo"
      @submit="session.onSubmitAnswer(id)"
      @next="session.onNext"
    />

    <!-- 报告阶段 -->
    <InterviewReportPanel
      v-else-if="session.stage.value === 'report'"
      :report="session.report.value"
      :questions="session.questions.value"
      :radar-dims="session.radarDims.value"
      :can-render-radar="session.canRenderRadar.value"
      :generating="session.finishTask.running.value"
      :interview-title="session.detail.value?.title ?? ''"
      @generate-report="session.onFinish(id)"
    />
  </div>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-6);
  max-width: 1240px;
  margin: 0 auto;
}

.head {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-4);
  align-items: center;
}

.head__main {
  flex: 1;
  min-width: 0;
}

.head__title {
  margin: 0 0 var(--mf-space-1);
  font-size: var(--mf-font-xl);
  font-weight: var(--mf-weight-semibold);
  letter-spacing: -0.02em;
}

.head__meta {
  margin: 0;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
  line-height: 1.6;
}

.head__actions {
  display: flex;
  gap: var(--mf-space-2);
  align-items: center;
}

.waiting {
  display: flex;
  gap: var(--mf-space-4);
  align-items: center;
  padding: var(--mf-space-5);
  background-color: var(--mf-bg-subtle);
  border-radius: var(--mf-radius-md);
}

.waiting__spinner {
  flex: none;
  width: 22px;
  height: 22px;
  border: 2px solid var(--mf-border-strong);
  border-top-color: var(--mf-primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .waiting__spinner {
    animation: none;
  }
}

.waiting__title {
  margin: 0 0 2px;
  font-size: var(--mf-font-sm);
  font-weight: var(--mf-weight-medium);
}

.waiting__sub {
  margin: 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.pane {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-4);
  padding: var(--mf-space-6);
  background-color: var(--mf-glass-card);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-xl);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.03);
}

.pane--center {
  align-items: center;
  padding: var(--mf-space-8);
  text-align: center;
}

.pane__title {
  margin: 0;
  font-size: var(--mf-font-md);
  font-weight: var(--mf-weight-medium);
}

.pane__text {
  margin: 0;
  font-size: var(--mf-font-sm);
  line-height: 1.7;
  color: var(--mf-text-secondary);
}

.pane__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-3);
}
</style>
