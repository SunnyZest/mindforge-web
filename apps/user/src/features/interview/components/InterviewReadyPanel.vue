<script setup lang="ts">
import { MagicStick, VideoPlay } from '@element-plus/icons-vue'

import type { InterviewQuestionVO } from '@mindforge/shared'

const QT_TEXT: Record<string, string> = {
  TECHNICAL: '技术',
  BEHAVIORAL: '行为',
  SITUATIONAL: '情景',
}

defineProps<{
  stage: 'empty' | 'ready'
  hasResumeOrJob: boolean
  questions: InterviewQuestionVO[]
  generating: boolean
}>()

const emit = defineEmits<{
  (e: 'generate'): void
  (e: 'start'): void
  (e: 'back-to-list'): void
}>()
</script>

<template>
  <!-- 还没出题 -->
  <section v-if="stage === 'empty'" class="pane pane--center">
    <h2 class="pane__title">还没出题</h2>
    <template v-if="!hasResumeOrJob">
      <p class="pane__text">
        这场面试创建时没有关联简历和职位，AI 没法出和你相关的题 —— 请回列表重新建一场，至少选一个。
      </p>
      <el-button type="primary" @click="emit('back-to-list')">
        回列表重新创建
      </el-button>
    </template>
    <template v-else>
      <p class="pane__text">
        点下面的按钮让 AI 结合你的简历、目标岗位及全站官方智库高频真题为你出题。这一步要等一会儿。
      </p>
      <el-button
        type="primary"
        :icon="MagicStick"
        :loading="generating"
        :disabled="generating"
        @click="emit('generate')"
      >
        生成题目
      </el-button>
    </template>
  </section>

  <!-- 出好题了，还没开始作答 -->
  <section v-else-if="stage === 'ready'" class="pane">
    <h2 class="pane__title">题目已就绪（{{ questions.length }} 道）</h2>
    <p class="pane__text">
      开始后逐题作答，每题提交后立刻能看到点评和得分。中途可以退出，回来接着答。
    </p>

    <ol class="preview">
      <li v-for="q in questions" :key="q.id">
        <span class="preview__no">{{ q.questionNo }}</span>
        <span class="preview__q">{{ q.question }}</span>
        <span class="preview__type">{{ QT_TEXT[q.questionType ?? ''] ?? q.questionType }}</span>
      </li>
    </ol>

    <div class="pane__actions">
      <el-button type="primary" :icon="VideoPlay" @click="emit('start')">开始作答</el-button>
      <el-button
        :icon="MagicStick"
        :loading="generating"
        :disabled="generating"
        @click="emit('generate')"
      >
        重新出题
      </el-button>
    </div>
    <p class="pane__note">重新出题会覆盖现有的 {{ questions?.length ?? 0 }} 道题。</p>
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

.pane__note {
  margin: 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.preview {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.preview li {
  display: flex;
  gap: var(--mf-space-3);
  align-items: baseline;
  padding: var(--mf-space-2) 0;
  border-bottom: 1px solid var(--mf-glass-border-soft);
}

.preview li:last-child {
  border-bottom: none;
}

.preview__no {
  flex: none;
  width: 20px;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.preview__q {
  flex: 1;
  font-size: var(--mf-font-sm);
  line-height: 1.6;
  color: var(--mf-text-secondary);
}

.preview__type {
  flex: none;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}
</style>
