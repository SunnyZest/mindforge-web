<script setup lang="ts">
import type { InterviewQuestionVO } from '@mindforge/shared'
import InterviewAnalysisView from './InterviewAnalysisView.vue'

defineProps<{
  questions: InterviewQuestionVO[]
}>()
</script>

<template>
  <section class="pane">
    <h2 class="pane__title">逐题回顾</h2>
    <div v-for="(q, i) in questions" :key="q.id" class="review">
      <div class="review__head">
        <span class="q__no">第 {{ q.questionNo }} 题</span>
        <span v-if="q.score !== null" class="score">{{ q.score }} 分</span>
      </div>
      <p class="q__text q__text--sm">{{ q.question }}</p>
      <p class="block__text block__text--sm">{{ q.userAnswer || '（没答）' }}</p>
      <InterviewAnalysisView v-if="q.aiAnalysis" :analysis="q.aiAnalysis" compact />
      <el-divider v-if="i < questions.length - 1" />
    </div>
  </section>
</template>

<style scoped>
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

.pane__title {
  margin: 0;
  font-size: var(--mf-font-md);
  font-weight: var(--mf-weight-medium);
}

.review {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-2);
}

.review__head {
  display: flex;
  gap: var(--mf-space-2);
  align-items: center;
}

.q__no {
  font-size: var(--mf-font-xs);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-secondary);
}

.q__text {
  margin: 0;
  font-size: var(--mf-font-md);
  line-height: 1.6;
}

.q__text--sm {
  font-size: var(--mf-font-sm);
  font-weight: var(--mf-weight-medium);
}

.block__text {
  margin: 0;
  font-size: var(--mf-font-sm);
  line-height: 1.7;
  color: var(--mf-text-secondary);
  white-space: pre-wrap;
}

.block__text--sm {
  padding: var(--mf-space-2) var(--mf-space-3);
  background-color: var(--mf-bg-subtle);
  border-radius: var(--mf-radius-md);
}

.score {
  font-size: var(--mf-font-xs);
  font-weight: var(--mf-weight-bold);
  color: var(--mf-primary);
}
</style>
