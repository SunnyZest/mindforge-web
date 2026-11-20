<script setup lang="ts">
import { Check } from '@element-plus/icons-vue'
import type { InterviewMistakeVO } from '@mindforge/shared'

const visible = defineModel<boolean>({ required: true })
const practiceAnswer = defineModel<string>('practiceAnswer', { required: true })

defineProps<{
  practicingItem: InterviewMistakeVO | null
  practiceSubmitting: boolean
}>()

const emit = defineEmits<{
  submit: []
}>()
</script>

<template>
  <el-dialog
    v-model="visible"
    title="错题针对性重练与 AI 重新评分"
    width="min(680px, 92vw)"
    :close-on-click-modal="!practiceSubmitting"
    :close-on-press-escape="!practiceSubmitting"
    :show-close="!practiceSubmitting"
  >
    <div v-if="practicingItem" class="practice-modal">
      <div class="practice-modal__q">
        <span class="practice-modal__tag">
          上次得分：{{ practicingItem.score ?? 0 }} 分（满 75 分即标记为已掌握）
        </span>
        <h4>{{ practicingItem.question }}</h4>
      </div>

      <div v-if="practicingItem.aiAnalysis?.missingPoints?.length" class="practice-modal__hint">
        <strong>上次漏答要点提示：</strong>
        <ul>
          <li v-for="(mp, idx) in practicingItem.aiAnalysis.missingPoints" :key="idx">
            {{ mp }}
          </li>
        </ul>
      </div>

      <el-input
        v-model="practiceAnswer"
        type="textarea"
        :rows="7"
        maxlength="6000"
        show-word-limit
        placeholder="请结合漏答要点，用结构化（如总-分-总或 STAR 法则）重新组织你的回答..."
        :disabled="practiceSubmitting"
      />
    </div>

    <template #footer>
      <el-button :disabled="practiceSubmitting" @click="visible = false">取消</el-button>
      <el-button
        type="primary"
        :icon="Check"
        :loading="practiceSubmitting"
        @click="emit('submit')"
      >
        {{ practiceSubmitting ? 'AI 正在评分中...' : '提交并重新评分' }}
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.practice-modal {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-3);
}

.practice-modal__q {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-1);
}

.practice-modal__tag {
  font-size: var(--mf-font-xs);
  color: var(--mf-warning);
}

.practice-modal__q h4 {
  margin: 0;
  font-size: var(--mf-font-sm);
  line-height: 1.5;
}

.practice-modal__hint {
  padding: var(--mf-space-3);
  font-size: var(--mf-font-xs);
  background: var(--mf-warning-subtle);
  border-radius: var(--mf-radius-md);
  color: var(--mf-warning-text);
}

.practice-modal__hint ul {
  margin: var(--mf-space-1) 0 0;
  padding-left: var(--mf-space-4);
  line-height: 1.6;
}
</style>
