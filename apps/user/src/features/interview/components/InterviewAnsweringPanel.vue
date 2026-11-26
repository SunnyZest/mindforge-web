<script setup lang="ts">
import { Promotion } from '@element-plus/icons-vue'

import type { InterviewQuestionVO } from '@mindforge/shared'

import InterviewAnalysisView from '@/features/interview/components/InterviewAnalysisView.vue'

const QT_TEXT: Record<string, string> = {
  TECHNICAL: '技术',
  BEHAVIORAL: '行为',
  SITUATIONAL: '情景',
}

const DIFF_TEXT: Record<string, string> = {
  EASY: '简单',
  MEDIUM: '中等',
  HARD: '困难',
}

defineProps<{
  questions: InterviewQuestionVO[]
  cursor: number
  current: InterviewQuestionVO | null
  answerText: string
  submitting: boolean
}>()

const emit = defineEmits<{
  (e: 'select', i: number): void
  (e: 'update:answerText', val: string): void
  (e: 'submit'): void
  (e: 'next'): void
}>()
</script>

<template>
  <div class="room">
    <!-- 题号导航 -->
    <nav class="nav">
      <button
        v-for="(q, i) in questions"
        :key="q.id"
        type="button"
        class="nav__item"
        :class="{
          'nav__item--on': i === cursor,
          'nav__item--done': q.answered,
        }"
        :title="
          q.answered
            ? `第 ${q.questionNo} 题（已答 ${q.score ?? '-'} 分）`
            : `第 ${q.questionNo} 题`
        "
        @click="emit('select', i)"
      >
        {{ q.questionNo }}
      </button>
    </nav>

    <!-- 题目 + 作答 -->
    <section class="pane">
      <div class="q__head">
        <span class="q__no">第 {{ current?.questionNo }} 题</span>
        <span v-if="current?.questionType" class="q__badge">
          {{ QT_TEXT[current.questionType] ?? current.questionType }}
        </span>
        <span v-if="current?.difficulty" class="q__badge q__badge--dim">
          {{ DIFF_TEXT[current.difficulty] ?? current.difficulty }}
        </span>
      </div>

      <p class="q__text">{{ current?.question }}</p>

      <!-- 已答：显示自己的回答 + 点评 -->
      <template v-if="current?.answered">
        <div class="block">
          <h3 class="block__label">你的回答</h3>
          <p class="block__text">{{ current.userAnswer || '（空）' }}</p>
        </div>

        <div class="block">
          <h3 class="block__label">
            点评
            <span v-if="current.score !== null" class="score">{{ current.score }} 分</span>
          </h3>
          <InterviewAnalysisView :analysis="current.aiAnalysis" />
        </div>

        <!-- 参考答案要点只在答完之后给 -->
        <div v-if="current.expectedPoints?.length" class="block">
          <h3 class="block__label">参考要点</h3>
          <ul class="points">
            <li v-for="(p, i) in current.expectedPoints" :key="i">{{ p }}</li>
          </ul>
        </div>

        <el-button
          v-if="cursor < questions.length - 1"
          type="primary"
          :icon="Promotion"
          @click="emit('next')"
        >
          下一题
        </el-button>
      </template>

      <!-- 未答：输入框 -->
      <template v-else>
        <h3 class="block__label">你的回答</h3>
        <el-input
          :model-value="answerText"
          type="textarea"
          :rows="10"
          placeholder="尽量写具体：用了什么方案、遇到什么问题、结果如何。答得越具体，点评越有用。"
          @update:model-value="emit('update:answerText', $event)"
        />
        <div class="pane__actions">
          <el-button
            type="primary"
            :icon="Promotion"
            :loading="submitting"
            :disabled="submitting"
            @click="emit('submit')"
          >
            提交答案
          </el-button>
        </div>
      </template>
    </section>
  </div>
</template>

<style scoped>
.room {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-4);
}

.nav {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-2);
}

.nav__item {
  width: 32px;
  height: 32px;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
  cursor: pointer;
  background-color: var(--mf-glass-tint);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-md);
  transition:
    background-color var(--mf-duration-fast) var(--mf-ease-out),
    color var(--mf-duration-fast) var(--mf-ease-out);
}

.nav__item:hover {
  color: var(--mf-text-primary);
  background-color: var(--mf-glass-tint-strong);
}

.nav__item--done {
  color: var(--mf-success-text);
  background-color: var(--mf-success-subtle);
}

.nav__item--on {
  color: var(--mf-text-primary);
  background-color: var(--mf-primary-subtle);
  border-color: var(--mf-primary);
}

.nav__item:focus-visible {
  outline: 2px solid var(--mf-primary);
  outline-offset: 2px;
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

.q__head {
  display: flex;
  gap: var(--mf-space-2);
  align-items: center;
}

.q__no {
  font-size: var(--mf-font-xs);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-primary-text);
}

.q__badge {
  padding: 0 var(--mf-space-2);
  font-size: var(--mf-font-xs);
  color: var(--mf-primary-text);
  background-color: var(--mf-primary-subtle);
  border-radius: var(--mf-radius-pill);
}

.q__badge--dim {
  color: var(--mf-text-tertiary);
  background-color: var(--mf-bg-subtle);
}

.q__text {
  margin: 0;
  font-size: var(--mf-font-md);
  font-weight: var(--mf-weight-medium);
  line-height: 1.7;
}

.block {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-2);
}

.block__label {
  display: flex;
  gap: var(--mf-space-2);
  align-items: baseline;
  margin: 0;
  font-size: var(--mf-font-xs);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-tertiary);
  letter-spacing: 0.04em;
}

.block__text {
  margin: 0;
  font-size: var(--mf-font-sm);
  line-height: 1.7;
  color: var(--mf-text-secondary);
  white-space: pre-wrap;
}

.score {
  padding: 0 var(--mf-space-2);
  font-size: var(--mf-font-xs);
  color: var(--mf-primary-text);
  background-color: var(--mf-primary-subtle);
  border-radius: var(--mf-radius-pill);
}

.points {
  margin: 0;
  padding-left: 1.2em;
  font-size: var(--mf-font-sm);
  line-height: 1.8;
  color: var(--mf-text-secondary);
}

.pane__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-3);
}
</style>
