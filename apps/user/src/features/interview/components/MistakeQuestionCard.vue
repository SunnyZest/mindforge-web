<script setup lang="ts">
import {
  EditPen,
  Hide,
  TrophyBase,
  View,
  WarningFilled,
} from '@element-plus/icons-vue'
import { formatDateTime, type InterviewMistakeVO } from '@mindforge/shared'

defineProps<{
  item: InterviewMistakeVO
  isRevealed: boolean
}>()

const emit = defineEmits<{
  toggleReveal: [questionId: string]
  practice: [item: InterviewMistakeVO]
  goInterview: [interviewId: string]
}>()

const QUESTION_TYPE_TEXT: Record<string, string> = {
  TECHNICAL: '技术深挖',
  BEHAVIORAL: '行为面试',
  SITUATIONAL: '情景实战',
}

const DIFF_TEXT: Record<string, string> = {
  EASY: '简单',
  MEDIUM: '中等',
  HARD: '困难',
}
</script>

<template>
  <article class="mcard" :class="{ 'mcard--mastered': item.mastered }">
    <header class="mcard__head">
      <div class="mcard__badges">
        <span class="badge" :class="item.mastered ? 'badge--ok' : 'badge--warn'">
          <el-icon v-if="item.mastered"><TrophyBase /></el-icon>
          <el-icon v-else><WarningFilled /></el-icon>
          {{ item.mastered ? '已掌握' : '待攻克' }} · {{ item.score ?? 0 }} 分
        </span>
        <span class="badge badge--neutral">
          {{ QUESTION_TYPE_TEXT[item.questionType ?? ''] ?? item.questionType ?? '综合' }}
        </span>
        <span class="badge badge--neutral">
          难度：{{ DIFF_TEXT[item.difficulty ?? ''] ?? item.difficulty ?? '中等' }}
        </span>
        <button
          type="button"
          class="mcard__source"
          @click="emit('goInterview', item.interviewId)"
        >
          来自：{{ item.interviewTitle }}（第 {{ item.questionNo }} 题）
        </button>
      </div>

      <span class="mcard__time">{{ formatDateTime(item.answeredAt) }}</span>
    </header>

    <!-- 题目内容 -->
    <h3 class="mcard__question">Q{{ item.questionNo }}. {{ item.question }}</h3>

    <!-- 候选人回答与 AI 诊断 -->
    <div class="mcard__body">
      <div class="ans-box">
        <span class="ans-box__label">我的最近作答</span>
        <p class="ans-box__text">{{ item.userAnswer || '（当时跳过了本题，未作答）' }}</p>
      </div>

      <div v-if="item.aiAnalysis?.comment" class="diag-box">
        <span class="diag-box__label">AI 面试官点评</span>
        <p class="diag-box__text">{{ item.aiAnalysis.comment }}</p>
      </div>

      <!-- 漏答的核心要点 -->
      <div v-if="item.aiAnalysis?.missingPoints?.length" class="missing-box">
        <span class="missing-box__label">⚠️ 回答遗漏的核心得分点（重练时请重点补充）：</span>
        <ul class="missing-box__list">
          <li v-for="(mp, idx) in item.aiAnalysis.missingPoints" :key="idx">{{ mp }}</li>
        </ul>
      </div>

      <!-- 面试官追问预演 -->
      <div v-if="item.aiAnalysis?.followUp" class="followup-box">
        <span class="followup-box__label">面试官深度追问预演：</span>
        <p class="followup-box__text">{{ item.aiAnalysis.followUp }}</p>
      </div>

      <!-- 折叠/展开标准参考答案要点 -->
      <div v-if="item.expectedPoints?.length && isRevealed" class="expected-box">
        <span class="expected-box__label">标准参考答案核心要点：</span>
        <ul class="expected-box__list">
          <li v-for="(ep, idx) in item.expectedPoints" :key="idx">{{ ep }}</li>
        </ul>
      </div>
    </div>

    <footer class="mcard__foot">
      <el-button
        v-if="item.expectedPoints?.length"
        size="small"
        :icon="isRevealed ? Hide : View"
        @click="emit('toggleReveal', item.questionId)"
      >
        {{ isRevealed ? '收起参考答案要点' : '查看标准参考答案要点' }}
      </el-button>

      <el-button
        size="small"
        type="primary"
        :icon="EditPen"
        @click="emit('practice', item)"
      >
        {{ item.mastered ? '再次巩固刷分' : '针对此题重练刷分' }}
      </el-button>
    </footer>
  </article>
</template>

<style scoped>
.mcard {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-3);
  padding: var(--mf-space-2) 0 var(--mf-space-2) var(--mf-space-4);
  border-left: 3px solid var(--mf-warning);
  transition: background-color var(--mf-duration-fast) var(--mf-ease-out);
}

.mcard:hover {
  background: color-mix(in srgb, var(--mf-text-primary) 3%, transparent);
}

.mcard--mastered {
  border-left-color: var(--mf-success);
}

.mcard__head {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-2);
  align-items: center;
  justify-content: space-between;
}

.mcard__badges {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-2);
  align-items: center;
}

.badge {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  padding: 2px 8px;
  font-size: 11px;
  font-weight: var(--mf-weight-medium);
  border-radius: var(--mf-radius-pill);
}

.badge--warn { background: var(--mf-warning-subtle); color: var(--mf-warning-text); }
.badge--ok { background: var(--mf-success-subtle); color: var(--mf-success-text); }
.badge--neutral { background: var(--mf-bg-subtle); color: var(--mf-text-secondary); }

.mcard__source {
  padding: 0;
  font-size: 11px;
  color: var(--mf-text-tertiary);
  background: none;
  border: none;
  cursor: pointer;
}

.mcard__source:hover {
  color: var(--mf-primary);
  text-decoration: underline;
}

.mcard__time {
  font-size: 11px;
  color: var(--mf-text-tertiary);
}

.mcard__question {
  margin: 0;
  font-size: var(--mf-font-md);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-primary);
  line-height: 1.5;
}

.mcard__body {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-3);
}

.ans-box, .diag-box, .missing-box, .followup-box, .expected-box {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-1);
  padding: var(--mf-space-3);
  border-radius: var(--mf-radius-md);
  font-size: var(--mf-font-xs);
}

.ans-box { background: var(--mf-bg-subtle); }
.diag-box { background: color-mix(in srgb, var(--mf-primary) 6%, transparent); }
.missing-box { background: color-mix(in srgb, var(--mf-warning) 8%, transparent); border-left: 2px solid var(--mf-warning); }
.followup-box { background: color-mix(in srgb, var(--mf-ai) 6%, transparent); }
.expected-box { background: color-mix(in srgb, var(--mf-success) 6%, transparent); border-left: 2px solid var(--mf-success); }

.ans-box__label, .diag-box__label, .missing-box__label, .followup-box__label, .expected-box__label {
  font-weight: var(--mf-weight-medium);
}

.missing-box__label { color: var(--mf-warning-text); }
.expected-box__label { color: var(--mf-success-text); }

.ans-box__text, .diag-box__text, .followup-box__text {
  margin: 0;
  line-height: 1.6;
}

.missing-box__list, .expected-box__list {
  margin: 0;
  padding-left: var(--mf-space-4);
  line-height: 1.6;
}

.mcard__foot {
  display: flex;
  justify-content: flex-end;
  gap: var(--mf-space-2);
  padding-top: var(--mf-space-2);
  border-top: 1px dashed var(--mf-glass-border-soft);
}
</style>
