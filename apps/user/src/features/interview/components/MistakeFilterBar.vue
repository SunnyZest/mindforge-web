<script setup lang="ts">
import { Refresh, Search } from '@element-plus/icons-vue'
import type {
  InterviewDifficulty,
  InterviewMistakeStatsVO,
  MistakeMasteryStatus,
  QuestionType,
} from '@mindforge/shared'

const masteryStatus = defineModel<MistakeMasteryStatus>('masteryStatus', { required: true })
const questionType = defineModel<QuestionType | undefined>('questionType')
const difficulty = defineModel<InterviewDifficulty | undefined>('difficulty')
const keyword = defineModel<string>('keyword', { required: true })

defineProps<{
  stats: InterviewMistakeStatsVO
}>()

const emit = defineEmits<{
  search: []
  refresh: []
  switchMastery: [status: MistakeMasteryStatus]
}>()

const MASTERY_TABS: { label: string; value: MistakeMasteryStatus }[] = [
  { label: '待攻克薄弱项 (<75分)', value: 'WEAK' },
  { label: '已攻克掌握 (≥75分)', value: 'MASTERED' },
  { label: '全部已答题目', value: 'ALL' },
]
</script>

<template>
  <div class="filter-wrap">
    <!-- 顶部四维统计小卡 -->
    <div class="stats-grid">
      <div class="stat-card">
        <span class="stat-card__label">累计已答题目</span>
        <strong class="stat-card__value">{{ stats.totalAnswered }}</strong>
        <span class="stat-card__sub">来自已完成的模拟面试</span>
      </div>

      <div class="stat-card stat-card--warn">
        <span class="stat-card__label">待攻克薄弱项 (&lt;75分)</span>
        <strong class="stat-card__value">{{ stats.weakCount }}</strong>
        <span class="stat-card__sub">建议针对漏答要点重新作答</span>
      </div>

      <div class="stat-card stat-card--ok">
        <span class="stat-card__label">已攻克掌握 (≥75分)</span>
        <strong class="stat-card__value">{{ stats.masteredCount }}</strong>
        <span class="stat-card__sub">重练达标后自动移入掌握库</span>
      </div>

      <div class="stat-card">
        <span class="stat-card__label">单题平均得分</span>
        <strong class="stat-card__value">
          {{ stats.averageScore !== null ? `${stats.averageScore} 分` : '—' }}
        </strong>
        <span class="stat-card__sub">随单题重练刷分实时更新</span>
      </div>
    </div>

    <!-- 筛选工具栏 -->
    <div class="toolbar">
      <div class="tabs">
        <button
          v-for="t in MASTERY_TABS"
          :key="t.value"
          type="button"
          class="tabs__item"
          :class="{ 'tabs__item--on': masteryStatus === t.value }"
          @click="emit('switchMastery', t.value)"
        >
          {{ t.label }}
        </button>
      </div>

      <div class="filters">
        <el-select
          v-model="questionType"
          placeholder="全部题型"
          clearable
          size="default"
          class="filters__select"
          @change="emit('search')"
        >
          <el-option label="技术深挖" value="TECHNICAL" />
          <el-option label="行为面试" value="BEHAVIORAL" />
          <el-option label="情景实战" value="SITUATIONAL" />
        </el-select>

        <el-select
          v-model="difficulty"
          placeholder="全部难度"
          clearable
          size="default"
          class="filters__select"
          @change="emit('search')"
        >
          <el-option label="简单" value="EASY" />
          <el-option label="中等" value="MEDIUM" />
          <el-option label="困难" value="HARD" />
        </el-select>

        <el-input
          v-model="keyword"
          placeholder="搜索题目关键词..."
          clearable
          class="filters__input"
          @keyup.enter="emit('search')"
          @clear="emit('search')"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>

        <el-button :icon="Refresh" @click="emit('refresh')">刷新</el-button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.filter-wrap {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-4);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--mf-space-3);
}

.stat-card {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-1);
  padding: var(--mf-space-4);
  background-color: var(--mf-glass-card);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-lg);
}

.stat-card--warn {
  border-color: color-mix(in srgb, var(--mf-warning) 30%, transparent);
}

.stat-card--ok {
  border-color: color-mix(in srgb, var(--mf-success) 30%, transparent);
}

.stat-card__label {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.stat-card__value {
  font-size: var(--mf-font-xl);
  font-weight: var(--mf-weight-bold);
  color: var(--mf-text-primary);
}

.stat-card--warn .stat-card__value {
  color: var(--mf-warning);
}

.stat-card--ok .stat-card__value {
  color: var(--mf-success);
}

.stat-card__sub {
  font-size: 11px;
  color: var(--mf-text-tertiary);
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-3);
  align-items: center;
  justify-content: space-between;
}

.tabs {
  display: inline-flex;
  padding: 3px;
  background-color: var(--mf-bg-subtle);
  border-radius: var(--mf-radius-md);
  border: 1px solid var(--mf-glass-border-soft);
}

.tabs__item {
  padding: 6px 12px;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
  background: none;
  border: none;
  border-radius: var(--mf-radius-sm);
  cursor: pointer;
  transition: all var(--mf-duration-fast) var(--mf-ease-out);
}

.tabs__item--on {
  font-weight: var(--mf-weight-medium);
  color: var(--mf-primary);
  background-color: var(--mf-bg-surface);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);
}

.filters {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-2);
  align-items: center;
}

.filters__select {
  width: 120px;
}

.filters__input {
  width: 200px;
}
</style>
