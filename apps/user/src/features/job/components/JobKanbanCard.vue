<script setup lang="ts">
import {
  ChatDotRound,
  Edit,
  Right,
  Timer,
} from '@element-plus/icons-vue'
import type { JobApplicationStage, JobKanbanCardVO } from '@mindforge/shared'
import { STAGE_OPTIONS, STAGE_TONES } from '../composables/useJobKanban'

defineProps<{
  card: JobKanbanCardVO
}>()

const emit = defineEmits<{
  detail: [card: JobKanbanCardVO]
  stageChange: [card: JobKanbanCardVO, nextStage: JobApplicationStage]
  crm: [card: JobKanbanCardVO]
  interview: [card: JobKanbanCardVO]
}>()

function formatScheduleTime(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return iso
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const h = String(d.getHours()).padStart(2, '0')
  const min = String(d.getMinutes()).padStart(2, '0')
  return `${m}-${day} ${h}:${min}`
}

function isUpcoming(iso: string | null): boolean {
  if (!iso) return false
  const t = new Date(iso).getTime()
  const now = Date.now()
  return t >= now && t <= now + 7 * 86400 * 1000
}
</script>

<template>
  <article class="k-card">
    <div class="k-card__top">
      <button type="button" class="k-card__title" @click="emit('detail', card)">
        {{ card.title }}
      </button>
      <el-dropdown
        trigger="click"
        @command="(st: JobApplicationStage) => emit('stageChange', card, st)"
      >
        <button
          type="button"
          class="k-card__stage-pill"
          :style="{
            color: STAGE_TONES[card.applicationStage]?.color,
            borderColor: STAGE_TONES[card.applicationStage]?.border,
          }"
        >
          移至 <el-icon><Right /></el-icon>
        </button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item
              v-for="opt in STAGE_OPTIONS"
              :key="opt.value"
              :command="opt.value"
              :disabled="card.applicationStage === opt.value"
            >
              {{ opt.label }}
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>

    <p class="k-card__company">
      {{ [card.companyName, card.location].filter(Boolean).join(' · ') || '未填公司' }}
    </p>

    <!-- 匹配度与面试进展徽章 -->
    <div class="k-card__pills">
      <span
        v-if="card.matchScore !== null"
        class="pill pill--match"
        :class="{
          'pill--match-high': card.matchScore >= 80,
          'pill--match-mid': card.matchScore >= 60 && card.matchScore < 80,
        }"
      >
        匹配度 {{ Math.round(card.matchScore) }}分
      </span>

      <span v-if="card.interviewCount > 0" class="pill pill--iv">
        模拟面 {{ card.interviewCount }} 场
        <template v-if="card.bestInterviewScore !== null">
          · {{ Math.round(card.bestInterviewScore) }}分
        </template>
      </span>

      <span v-if="card.linkedResumeName" class="pill pill--resume" :title="card.linkedResumeName">
        {{ card.linkedResumeName }}
      </span>

      <span v-if="card.salaryOffer" class="pill pill--salary">
        {{ card.salaryOffer }}
      </span>
    </div>

    <!-- 下一场日程提醒 -->
    <div
      v-if="card.nextActionAt"
      class="k-card__schedule"
      :class="{ 'k-card__schedule--upcoming': isUpcoming(card.nextActionAt) }"
    >
      <el-icon><Timer /></el-icon>
      <span>{{ formatScheduleTime(card.nextActionAt) }} 待办提醒</span>
    </div>

    <!-- 备忘笔记预览 -->
    <p v-if="card.crmNotes" class="k-card__notes" :title="card.crmNotes">
      {{ card.crmNotes }}
    </p>

    <!-- 卡片底部快捷动作 -->
    <footer class="k-card__footer">
      <el-button size="small" text type="primary" :icon="Edit" @click="emit('crm', card)">
        跟进记录
      </el-button>
      <el-button
        size="small"
        text
        type="primary"
        :icon="ChatDotRound"
        @click="emit('interview', card)"
      >
        模拟面试
      </el-button>
    </footer>
  </article>
</template>

<style scoped>
.k-card {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-2);
  padding: var(--mf-space-3);
  background-color: var(--mf-bg-surface);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-md);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.02);
  transition: all var(--mf-duration-fast) var(--mf-ease-out);
}

.k-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.05);
  border-color: var(--mf-glass-border-strong);
}

.k-card__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--mf-space-2);
}

.k-card__title {
  margin: 0;
  padding: 0;
  font-size: var(--mf-font-sm);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-primary);
  background: none;
  border: none;
  cursor: pointer;
  text-align: left;
  line-height: 1.4;
}

.k-card__title:hover {
  color: var(--mf-primary);
}

.k-card__stage-pill {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 1px 6px;
  font-size: 11px;
  background: none;
  border: 1px solid transparent;
  border-radius: var(--mf-radius-pill);
  cursor: pointer;
  white-space: nowrap;
}

.k-card__company {
  margin: 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.k-card__pills {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.pill {
  padding: 1px 6px;
  font-size: 10px;
  border-radius: var(--mf-radius-pill);
  background: var(--mf-bg-subtle);
  color: var(--mf-text-secondary);
  border: 1px solid var(--mf-glass-border-soft);
}

.pill--match-high { background: rgba(34, 197, 94, 0.12); color: #16a34a; }
.pill--match-mid { background: rgba(59, 130, 246, 0.12); color: #2563eb; }
.pill--iv { background: rgba(147, 51, 234, 0.1); color: #7e22ce; }
.pill--resume { max-width: 120px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pill--salary { background: rgba(245, 158, 11, 0.12); color: #d97706; }

.k-card__schedule {
  display: flex;
  gap: 4px;
  align-items: center;
  font-size: 11px;
  color: var(--mf-text-tertiary);
  padding: 2px 6px;
  background: var(--mf-bg-subtle);
  border-radius: var(--mf-radius-sm);
}

.k-card__schedule--upcoming {
  color: var(--mf-warning-text);
  background: var(--mf-warning-subtle);
}

.k-card__notes {
  margin: 0;
  font-size: 11px;
  color: var(--mf-text-tertiary);
  background: var(--mf-bg-subtle);
  padding: 4px 6px;
  border-radius: var(--mf-radius-sm);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.k-card__footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--mf-space-1);
  padding-top: var(--mf-space-1);
  border-top: 1px dashed var(--mf-glass-border-soft);
}
</style>
