<script setup lang="ts">
import { Briefcase, Plus, Trophy } from '@element-plus/icons-vue'
import { toRef } from 'vue'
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

    <!-- 8 列横向流动看板 -->
    <div v-else class="board">
      <div v-for="col in columns" :key="col.stage" class="column">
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
        <div class="column__cards">
          <JobKanbanCard
            v-for="card in col.cards"
            :key="card.id"
            :card="card"
            @detail="openDetail"
            @stage-change="(c: JobKanbanCardVO, st: JobApplicationStage) => onQuickStageChange(c, st)"
            @crm="openCrmDialog"
            @interview="startMockInterview"
          />

          <!-- 空列占位 -->
          <div v-if="col.cards.length === 0" class="column__empty">
            <span class="column__empty-dot" :style="{ background: STAGE_TONES[col.stage]?.color }" />
            <span>暂无岗位</span>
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

.board {
  display: grid;
  grid-template-columns: repeat(8, minmax(240px, 1fr));
  gap: 14px;
  overflow-x: auto;
  padding-bottom: var(--mf-space-3);
  min-height: 480px;
}

.column {
  display: flex;
  flex-direction: column;
  border-right: 1px solid var(--mf-border-soft);
  overflow: hidden;
  max-height: 75vh;
}

.column:last-child {
  border-right: none;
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
  padding: 10px 8px 10px 0;
  overflow-y: auto;
  flex: 1;
}

.column__empty {
  display: flex;
  gap: 6px;
  align-items: center;
  justify-content: center;
  height: 90px;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.column__empty-dot {
  width: 6px;
  height: 6px;
  opacity: 0.55;
  border-radius: 50%;
}
</style>
