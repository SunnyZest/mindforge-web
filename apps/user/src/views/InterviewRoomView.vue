<script setup lang="ts">
import { Back, Check, Delete } from '@element-plus/icons-vue'
import { computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AiWaitPanel from '@/components/AiWaitPanel.vue'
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
            {{ DIFF_TEXT[session.detail.value.difficulty] ?? session.detail.value.difficulty }} · 已结合全站真题出题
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

    <!-- 出题等待：只有真实耗时，不演阶段 -->
    <AiWaitPanel
      v-if="session.generateTask.running.value"
      title="正在出题"
      detail="结合你的简历和目标岗位生成题目"
      :elapsed="session.generateTask.elapsed.value"
    />

    <!-- 报告等待 -->
    <AiWaitPanel
      v-else-if="session.finishTask.running.value"
      title="正在生成复盘报告"
      detail="逐题评分并整理错题"
      :elapsed="session.finishTask.elapsed.value"
    />

    <!-- 单题作答评分等待 -->
    <AiWaitPanel
      v-else-if="session.answerTask.running.value"
      title="正在评析这道题"
      detail="评分完成后会给出下一道题"
      :elapsed="session.answerTask.elapsed.value"
    />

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

.pane {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-4);
  padding: var(--mf-space-4) 0;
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
