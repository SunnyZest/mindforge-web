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
      <el-button
        size="small"
        text
        type="primary"
        class="k-card__action k-card__action--ghost"
        :icon="Edit"
        @click="emit('crm', card)"
      >
        跟进记录
      </el-button>
      <el-button
        size="small"
        text
        type="primary"
        class="k-card__action k-card__action--ai"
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
  padding: 12px;
  background-color: color-mix(in srgb, var(--mf-bg-surface) 84%, transparent);
  border: 1px solid var(--mf-border);
  border-radius: var(--mf-radius-md);
  box-shadow: 0 1px 3px rgb(0 0 0 / 5%);
  transition:
    background-color 0.16s ease,
    border-color 0.16s ease,
    box-shadow 0.16s ease;
}

.k-card:hover {
  background-color: var(--mf-bg-surface);
  border-color: color-mix(in srgb, var(--mf-primary) 36%, var(--mf-border));
  box-shadow: 0 4px 12px color-mix(in srgb, var(--mf-primary) 10%, transparent);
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
  font-size: 10.5px;
  background: none;
  color: var(--mf-text-secondary);
  border: none;
  border-radius: var(--mf-radius-pill);
}

.pill--match-high { background: var(--mf-success-subtle); color: var(--mf-success-text); }
.pill--match-mid { background: var(--mf-primary-subtle); color: var(--mf-primary-text); }
.pill--iv { background: var(--mf-ai-subtle); color: var(--mf-ai-text); }
.pill--resume { max-width: 120px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pill--salary { background: var(--mf-accent-subtle); color: var(--mf-accent-text); }

.k-card__schedule {
  display: flex;
  gap: 4px;
  align-items: center;
  font-size: 11px;
  color: var(--mf-text-tertiary);
}

.k-card__schedule--upcoming {
  color: var(--mf-warning-text);
}

.k-card__notes {
  margin: 0;
  font-size: 11px;
  color: var(--mf-text-tertiary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.k-card__footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  padding-top: var(--mf-space-1);
}

.k-card__footer :deep(.el-button.k-card__action) {
  height: 26px;
  margin-left: 0;
  padding: 0 9px;
  font-size: 11.5px;
  font-weight: var(--mf-weight-medium);
  border: 1px solid transparent;
  border-radius: var(--mf-radius-sm);
}

.k-card__footer :deep(.k-card__action--ghost) {
  color: var(--mf-text-secondary);
  background-color: transparent;
  border-color: var(--mf-border-soft);
}

.k-card__footer :deep(.k-card__action--ghost:hover) {
  color: var(--mf-text-primary);
  background-color: color-mix(in srgb, var(--mf-text-primary) 5%, transparent);
  border-color: var(--mf-border-strong);
}

/* 模拟面试属于 AI 能力：用 AI 紫浅底 + 描边突出 */
.k-card__footer :deep(.k-card__action--ai) {
  color: var(--mf-ai-text);
  background-color: var(--mf-ai-subtle);
  border-color: color-mix(in srgb, var(--mf-ai) 26%, transparent);
}

.k-card__footer :deep(.k-card__action--ai:hover) {
  color: var(--mf-ai-text);
  background-color: color-mix(in srgb, var(--mf-ai) 18%, transparent);
  border-color: color-mix(in srgb, var(--mf-ai) 42%, transparent);
}
</style>
