<script setup lang="ts">
import {
  Check,
  Clock,
  Delete,
  Edit,
  Location,
  Plus,
  VideoCamera,
} from '@element-plus/icons-vue'
import {
  JOB_EVENT_MODE_LABELS,
  JOB_EVENT_TYPE_LABELS,
  type JobEventStatus,
  type JobEventVO,
} from '@mindforge/shared'
import {
  STATUS_LABELS,
  TYPE_TONE,
  remindTitle,
  timeOf,
} from '../composables/useCalendarGridMatrix'

defineProps<{
  selectedDate: string
  selectedInMonth: boolean
  events: JobEventVO[]
}>()

const emit = defineEmits<{
  create: [date: string]
  edit: [ev: JobEventVO]
  setStatus: [ev: JobEventVO, status: JobEventStatus]
  remove: [ev: JobEventVO]
}>()
</script>

<template>
  <aside class="cal__side">
    <header class="cal__side-head">
      <div>
        <h4 class="cal__side-title">
          {{ selectedDate }}
          <em v-if="!selectedInMonth" class="cal__side-off">非本月</em>
        </h4>
        <p class="cal__side-sub">{{ events.length }} 场安排</p>
      </div>
      <el-button text :icon="Plus" @click="emit('create', selectedDate)">加一场</el-button>
    </header>

    <el-empty
      v-if="events.length === 0"
      description="这天没有安排"
      :image-size="72"
    />

    <ul v-else class="cal__list">
      <li
        v-for="ev in events"
        :key="ev.id"
        class="cal__item"
        :class="{
          'cal__item--done': ev.status === 'DONE',
          'cal__item--cancelled': ev.status === 'CANCELLED',
        }"
        :style="{ '--tone': TYPE_TONE[ev.eventType] }"
      >
        <div class="cal__item-head">
          <span class="cal__item-time">{{ timeOf(ev.eventAt) }}</span>
          <span class="cal__item-type">{{ JOB_EVENT_TYPE_LABELS[ev.eventType] }}</span>
          <span class="cal__item-status">{{ STATUS_LABELS[ev.status] }}</span>
          <span
            v-if="ev.remindedAt"
            class="cal__item-reminded mf-glass--chip"
            :title="remindTitle(ev)"
          >
            已提醒
          </span>
        </div>

        <h5 class="cal__item-title">{{ ev.title }}</h5>

        <p class="cal__item-meta">
          <span v-if="ev.companyName">
            <el-icon><Location /></el-icon>{{ ev.companyName }}
          </span>
          <span v-if="ev.durationMinutes">
            <el-icon><Clock /></el-icon>{{ ev.durationMinutes }} 分钟
          </span>
          <span v-if="ev.eventMode">
            <el-icon><VideoCamera /></el-icon>{{ JOB_EVENT_MODE_LABELS[ev.eventMode] }}
          </span>
        </p>

        <p v-if="ev.location" class="cal__item-line">地点：{{ ev.location }}</p>
        <p v-if="ev.note" class="cal__item-line">备注：{{ ev.note }}</p>

        <div class="cal__item-actions">
          <el-button
            v-if="ev.status === 'PENDING'"
            size="small"
            text
            type="success"
            :icon="Check"
            @click="emit('setStatus', ev, 'DONE')"
          >
            完成
          </el-button>
          <el-button
            v-if="ev.status === 'PENDING'"
            size="small"
            text
            @click="emit('setStatus', ev, 'CANCELLED')"
          >
            取消
          </el-button>
          <el-button
            v-else
            size="small"
            text
            @click="emit('setStatus', ev, 'PENDING')"
          >
            恢复待进行
          </el-button>
          <el-button size="small" text :icon="Edit" @click="emit('edit', ev)">编辑</el-button>
          <el-button size="small" text type="danger" :icon="Delete" @click="emit('remove', ev)">
            删除
          </el-button>
        </div>
      </li>
    </ul>
  </aside>
</template>

<style scoped>
.cal__side {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px;
  border-radius: var(--mf-radius-lg);
  border: 1px solid var(--mf-glass-border-soft);
  background: var(--mf-glass-card);
  max-height: calc(84px * 6 + 6px * 5 + 32px);
  overflow-y: auto;
}

.cal__side-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--mf-glass-border-soft);
}

.cal__side-title {
  margin: 0;
  font-size: var(--mf-font-md);
  font-weight: 600;
  color: var(--mf-text-primary);
  font-family: var(--mf-font-mono, ui-monospace, monospace);
}

.cal__side-off {
  font-style: normal;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
  margin-left: 6px;
  font-family: var(--mf-font-sans);
}

.cal__side-sub {
  margin: 2px 0 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.cal__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.cal__item {
  padding: 10px 12px;
  border-radius: var(--mf-radius-md);
  border: 1px solid var(--mf-glass-border-soft);
  border-left: 3px solid var(--tone);
  background: var(--mf-bg-subtle);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.cal__item--done {
  opacity: 0.65;
}

.cal__item--cancelled {
  opacity: 0.45;
  filter: grayscale(0.8);
}

.cal__item-head {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: var(--mf-font-xs);
}

.cal__item-time {
  font-family: var(--mf-font-mono, ui-monospace, monospace);
  font-weight: 600;
  color: var(--mf-text-primary);
}

.cal__item-type {
  color: var(--tone);
  font-weight: 600;
}

.cal__item-status {
  margin-left: auto;
  font-size: 11px;
  color: var(--mf-text-tertiary);
}

.cal__item-reminded {
  font-size: 10px;
  padding: 1px 6px;
  border-radius: var(--mf-radius-pill);
  color: var(--mf-warning-text);
  background: var(--mf-warning-subtle);
  border: 1px solid color-mix(in srgb, var(--mf-warning) 30%, transparent);
}

.cal__item-title {
  margin: 0;
  font-size: var(--mf-font-sm);
  font-weight: 600;
  color: var(--mf-text-primary);
}

.cal__item-meta {
  margin: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
}

.cal__item-meta span {
  display: inline-flex;
  gap: 4px;
  align-items: center;
}

.cal__item-line {
  margin: 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
  line-height: 1.4;
}

.cal__item-actions {
  display: flex;
  gap: 4px;
  margin-top: 4px;
  padding-top: 6px;
  border-top: 1px dashed var(--mf-glass-border-soft);
}
</style>
