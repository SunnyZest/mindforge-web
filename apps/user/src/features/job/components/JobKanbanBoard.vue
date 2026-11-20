<script setup lang="ts">
import { Trophy } from '@element-plus/icons-vue'
import { toRef } from 'vue'
import { useRouter } from 'vue-router'
import type { JobApplicationStage, JobKanbanCardVO } from '@mindforge/shared'
import JobCrmDialog from '@/features/job/components/JobCrmDialog.vue'
import { STAGE_TONES, useJobKanban } from '../composables/useJobKanban'
import JobKanbanCard from './JobKanbanCard.vue'
import JobKanbanStatsStrip from './JobKanbanStatsStrip.vue'

const props = defineProps<{
  keyword?: string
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

    <!-- 8 列横向流动看板 -->
    <div class="board">
      <div v-for="col in columns" :key="col.stage" class="column">
        <!-- 列头 -->
        <header
          class="column__head"
          :style="{
            backgroundColor: STAGE_TONES[col.stage]?.bg,
            borderTopColor: STAGE_TONES[col.stage]?.color,
          }"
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
            title="把拿到的 Offer 录进五维对比器"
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
  background-color: var(--mf-bg-subtle);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-lg);
  overflow: hidden;
  max-height: 75vh;
}

.column__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border-top: 3px solid transparent;
  background-color: var(--mf-bg-surface);
  border-bottom: 1px solid var(--mf-glass-border-soft);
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
  color: #16a34a;
  text-decoration: none;
}

.column__offer-link:hover {
  text-decoration: underline;
}

.column__cards {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px;
  overflow-y: auto;
  flex: 1;
}

.column__empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 90px;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
  border: 1px dashed var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-md);
}
</style>
