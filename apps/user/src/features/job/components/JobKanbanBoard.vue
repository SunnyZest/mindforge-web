<script setup lang="ts">
import { Briefcase, Plus, Trophy } from '@element-plus/icons-vue'
import { computed, ref, toRef } from 'vue'
import { useRouter } from 'vue-router'
import type { JobApplicationStage, JobKanbanCardVO } from '@mindforge/shared'
import EmptyGuidePanel from '@/components/empty/EmptyGuidePanel.vue'
import JobCrmDialog from '@/features/job/components/JobCrmDialog.vue'
import { STAGE_TONES, useJobKanban } from '../composables/useJobKanban'
import JobKanbanCard from './JobKanbanCard.vue'
import JobKanbanStatsStrip from './JobKanbanStatsStrip.vue'

const props = defineProps<{
  keyword?: string
}>()

const emit = defineEmits<{
  (e: 'create'): void
}>()

const router = useRouter()
const {
  loading,
  columns,
  stats,
  crmDialogVisible,
  activeCard,
  loadData,
  onQuickStageChange,
  openCrmDialog,
} = useJobKanban(toRef(props, 'keyword'))

/** 默认只显示有职位的阶段，避免 8 列空看板撑出横向滚动 */
const showEmpty = ref(false)
const visibleColumns = computed(() =>
  showEmpty.value ? columns.value : columns.value.filter((col) => col.cards.length > 0),
)

/** 新用户空状态里的静态示例，不写库、不可交互 */
const DEMO_COLUMNS = [
  { title: '待投递', job: 'Java 后端开发', company: 'A 公司' },
  { title: '面试中', job: '前端工程师', company: 'B 公司' },
  { title: '已获 Offer', job: '全栈开发', company: 'C 公司' },
]

function openDetail(card: JobKanbanCardVO): void {
  void router.push({ name: 'job-detail', params: { id: card.id } })
}

function startMockInterview(card: JobKanbanCardVO): void {
  void router.push({
    name: 'interviews',
    query: { targetJobId: card.id, targetJobTitle: card.title },
  })
}

defineExpose({ refresh: loadData })
</script>

<template>
  <div v-loading="loading" class="kanban-wrapper">
    <!-- 顶部统计指标通栏子组件 -->
    <JobKanbanStatsStrip :stats="stats" />

    <EmptyGuidePanel
      v-if="!loading && stats.totalTracked === 0"
      title="看板还是空的"
      tone="blue"
    >
      <template #icon><Briefcase /></template>
      <div class="demo-board">
        <div v-for="col in DEMO_COLUMNS" :key="col.title" class="demo-board__col">
          <span class="demo-board__head">{{ col.title }}</span>
          <div class="demo-board__card">
            <span class="demo-board__tag">示例</span>
            <span class="demo-board__job">{{ col.job }}</span>
            <span class="demo-board__company">{{ col.company }}</span>
          </div>
        </div>
      </div>
      <template #actions>
        <el-button type="primary" :icon="Plus" @click="emit('create')">添加第一个职位</el-button>
      </template>
    </EmptyGuidePanel>

    <!-- 阶段看板：默认只展示有职位的阶段，全部阶段可手动展开 -->
    <div v-else class="board-wrap">
      <div class="board__bar">
        <span class="board__hint">
          {{ showEmpty ? '已显示全部阶段' : '默认只展示有职位的阶段' }}
        </span>
        <button type="button" class="board__toggle" @click="showEmpty = !showEmpty">
          {{ showEmpty ? '隐藏空阶段' : '显示全部阶段' }}
        </button>
      </div>

      <div v-if="visibleColumns.length === 0" class="board__empty">没有匹配的职位</div>

      <div v-else class="board">
        <div
          v-for="col in visibleColumns"
          :key="col.stage"
          class="column"
          :class="{ 'column--empty': col.cards.length === 0 }"
        >
          <!-- 列头 -->
          <header
            class="column__head"
            :style="{ borderTopColor: STAGE_TONES[col.stage]?.color }"
          >
            <div class="column__title-wrap">
              <span class="column__title" :style="{ color: STAGE_TONES[col.stage]?.color }">
                {{ col.title }}
              </span>
              <span class="column__badge">{{ col.count }}</span>
            </div>
            <!-- 已获 Offer 列专属对比入口 -->
            <router-link
              v-if="col.stage === 'OFFER'"
              to="/offers"
              class="column__offer-link"
              title="把拿到的 Offer 录进对比工具"
            >
              <el-icon><Trophy /></el-icon>
              <span>去对比</span>
            </router-link>
          </header>

          <!-- 卡片列表（卡片子组件） -->
          <div v-if="col.cards.length > 0" class="column__cards">
            <JobKanbanCard
              v-for="card in col.cards"
              :key="card.id"
              :card="card"
              @detail="openDetail"
              @stage-change="(c: JobKanbanCardVO, st: JobApplicationStage) => onQuickStageChange(c, st)"
              @crm="openCrmDialog"
              @interview="startMockInterview"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- 跟进编辑弹窗 -->
    <JobCrmDialog v-model="crmDialogVisible" :job="activeCard" @saved="loadData" />
  </div>
</template>

<style scoped>
.kanban-wrapper {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-5);
  width: 100%;
}

.demo-board {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--mf-space-5);
}

.demo-board__col {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: var(--mf-space-3) 0;
  border-top: 1px solid var(--mf-border-soft);
}

.demo-board__head {
  font-size: var(--mf-font-xs);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-secondary);
}

.demo-board__card {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px 0;
  border-bottom: 1px solid var(--mf-border-soft);
}

.demo-board__tag {
  font-size: 10px;
  color: var(--mf-text-tertiary);
}

.demo-board__job {
  font-size: var(--mf-font-xs);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-primary);
}

.demo-board__company {
  font-size: 11px;
  color: var(--mf-text-tertiary);
}

@media (max-width: 720px) {
  .demo-board {
    grid-template-columns: 1fr;
  }
}

.board-wrap {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.board__bar {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
}

.board__hint {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.board__toggle {
  padding: 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-primary-text);
  cursor: pointer;
  background: none;
  border: none;
}

.board__toggle:hover {
  text-decoration: underline;
}

.board__empty {
  padding: 28px 0;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-tertiary);
  text-align: center;
}

.board {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 14px;
  align-items: start;
}

.column {
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
  background-color: color-mix(in srgb, var(--mf-bg-surface) 55%, transparent);
  border: 1px solid var(--mf-border-soft);
  border-radius: var(--mf-radius-md);
}

.column--empty {
  opacity: 0.78;
}

.column__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border-top: 3px solid transparent;
  border-bottom: 1px solid var(--mf-border-soft);
}

.column__title-wrap {
  display: flex;
  align-items: center;
  gap: var(--mf-space-2);
}

.column__title {
  font-size: var(--mf-font-sm);
  font-weight: var(--mf-weight-medium);
}

.column__badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 4px;
  font-size: 11px;
  font-weight: var(--mf-weight-medium);
  border-radius: var(--mf-radius-pill);
  background-color: var(--mf-glass-subtle);
  color: var(--mf-text-secondary);
}

.column__offer-link {
  display: inline-flex;
  gap: 2px;
  align-items: center;
  font-size: 11px;
  color: var(--mf-success-text);
  text-decoration: none;
}

.column__offer-link:hover {
  text-decoration: underline;
}

.column__cards {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px;
}
</style>
