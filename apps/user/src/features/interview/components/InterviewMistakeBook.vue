<script setup lang="ts">
import { useRouter } from 'vue-router'
import type { InterviewMistakeStatsVO } from '@mindforge/shared'
import { useMistakePractice } from '../composables/useMistakePractice'
import MistakeFilterBar from './MistakeFilterBar.vue'
import MistakePracticeDialog from './MistakePracticeDialog.vue'
import MistakeQuestionCard from './MistakeQuestionCard.vue'

const emit = defineEmits<{
  statsLoaded: [stats: InterviewMistakeStatsVO]
}>()

const router = useRouter()
const {
  loading,
  stats,
  rows,
  total,
  query,
  revealedIds,
  practiceVisible,
  practicingItem,
  practiceAnswer,
  practiceSubmitting,
  emptyText,
  loadList,
  refreshAll,
  onSwitchMastery,
  onSearch,
  toggleReveal,
  openPractice,
  submitPractice,
} = useMistakePractice((event, s) => emit(event, s))

function goInterview(interviewId: string): void {
  void router.push({ name: 'interview-room', params: { id: interviewId } })
}
</script>

<template>
  <div class="mb">
    <!-- 顶部四维统计小卡与筛选栏子组件 -->
    <MistakeFilterBar
      v-model:mastery-status="query.masteryStatus"
      v-model:question-type="query.questionType"
      v-model:difficulty="query.difficulty"
      v-model:keyword="query.keyword"
      :stats="stats"
      @search="onSearch"
      @refresh="refreshAll"
      @switch-mastery="onSwitchMastery"
    />

    <!-- 错题闪卡列表（支持大规模数据流畅滚动的 content-visibility） -->
    <div v-loading="loading" class="list">
      <MistakeQuestionCard
        v-for="item in rows"
        :key="item.questionId"
        :item="item"
        :is-revealed="revealedIds.has(item.questionId)"
        @toggle-reveal="toggleReveal"
        @practice="openPractice"
        @go-interview="goInterview"
      />
    </div>

    <el-empty v-if="!loading && rows.length === 0" :description="emptyText" />

    <el-pagination
      v-if="total > query.pageSize"
      v-model:current-page="query.page"
      v-model:page-size="query.pageSize"
      :total="total"
      :page-sizes="[10, 20, 50]"
      layout="total, sizes, prev, pager, next"
      class="mb__pager"
      @change="() => loadList()"
    />

    <!-- 单题重练作答弹窗子组件 -->
    <MistakePracticeDialog
      v-model="practiceVisible"
      v-model:practice-answer="practiceAnswer"
      :practicing-item="practicingItem"
      :practice-submitting="practiceSubmitting"
      @submit="submitPractice"
    />
  </div>
</template>

<style scoped>
.mb {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-4);
}

.list {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-4);
  /* 虚拟长列表渲染优化：视口外卡片跳过渲染布局，极大提升上百条时的滚动手感与帧率 */
  content-visibility: auto;
  contain-intrinsic-size: 0 160px;
}

.mb__pager {
  display: flex;
  justify-content: flex-end;
  margin-top: var(--mf-space-3);
}
</style>
