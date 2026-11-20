<script setup lang="ts">
import { Bell } from '@element-plus/icons-vue'
import type { JobEventVO } from '@mindforge/shared'
import {
  TYPE_TONE,
  WEEKDAYS,
  type CalendarGridDay,
  remindTitle,
  timeOf,
} from '../composables/useCalendarGridMatrix'

defineProps<{
  gridDays: CalendarGridDay[]
  selectedDate: string
  eventsOf: (dateKey: string) => JobEventVO[]
}>()

const emit = defineEmits<{
  pick: [dateKey: string]
  edit: [ev: JobEventVO]
}>()
</script>

<template>
  <div class="cal__grid">
    <div v-for="w in WEEKDAYS" :key="w" class="cal__weekday">{{ w }}</div>

    <div
      v-for="d in gridDays"
      :key="d.key"
      class="cal__cell"
      :class="{
        'cal__cell--out': !d.inMonth,
        'cal__cell--today': d.isToday,
        'cal__cell--active': d.key === selectedDate,
        'cal__cell--weekend': d.isWeekend && d.inMonth,
      }"
      @click="emit('pick', d.key)"
    >
      <div class="cal__daynum">
        <span>{{ d.day }}</span>
        <span v-if="d.isToday" class="cal__today-tag">今天</span>
      </div>

      <div class="cal__chips">
        <div
          v-for="ev in eventsOf(d.key).slice(0, 2)"
          :key="ev.id"
          class="cal__chip"
          :class="{
            'cal__chip--done': ev.status === 'DONE',
            'cal__chip--cancelled': ev.status === 'CANCELLED',
          }"
          :style="{ '--tone': TYPE_TONE[ev.eventType] }"
          :title="remindTitle(ev)"
          @click.stop="emit('edit', ev)"
        >
          <span class="cal__chip-time">{{ timeOf(ev.eventAt) }}</span>
          <span class="cal__chip-text">{{ ev.title }}</span>
          <el-icon v-if="ev.remindedAt" class="cal__chip-bell"><Bell /></el-icon>
        </div>
        <span v-if="eventsOf(d.key).length > 2" class="cal__more">
          +{{ eventsOf(d.key).length - 2 }}
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cal__grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 1px;
  background: var(--mf-glass-border-soft);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-lg);
  overflow: hidden;
}

.cal__weekday {
  padding: 8px 6px;
  font-size: var(--mf-font-xs);
  font-weight: 600;
  text-align: center;
  color: var(--mf-text-tertiary);
  background: var(--mf-glass-tint);
}

.cal__cell {
  position: relative;
  min-height: 84px;
  padding: 6px;
  background: var(--mf-bg-surface);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  transition: background-color var(--mf-duration-fast) var(--mf-ease-out);
}

.cal__cell:hover {
  background: color-mix(in srgb, var(--mf-primary-subtle) 24%, var(--mf-bg-surface));
}

.cal__cell--out {
  background: var(--mf-bg-subtle);
  opacity: 0.45;
}

.cal__cell--weekend {
  background: color-mix(in srgb, var(--mf-bg-subtle) 30%, var(--mf-bg-surface));
}

.cal__cell--active {
  outline: 2px solid var(--mf-primary);
  outline-offset: -2px;
  z-index: 1;
}

.cal__daynum {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: var(--mf-font-xs);
  font-weight: 500;
  color: var(--mf-text-secondary);
  margin-bottom: 4px;
}

.cal__cell--today .cal__daynum {
  color: var(--mf-primary);
  font-weight: 700;
}

.cal__today-tag {
  font-size: 10px;
  padding: 0 4px;
  border-radius: var(--mf-radius-pill);
  background: var(--mf-primary);
  color: #fff;
}

.cal__chips {
  display: flex;
  flex-direction: column;
  gap: 3px;
  flex: 1;
}

.cal__chip {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 2px 5px;
  border-radius: var(--mf-radius-sm);
  font-size: 11px;
  line-height: 1.3;
  color: var(--tone, var(--mf-primary));
  background: color-mix(in srgb, var(--tone, var(--mf-primary)) 12%, transparent);
  border-left: 2px solid var(--tone, var(--mf-primary));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cal__chip--done {
  opacity: 0.55;
  text-decoration: line-through;
}

.cal__chip--cancelled {
  opacity: 0.35;
  text-decoration: line-through;
}

.cal__chip-time {
  font-size: 10px;
  opacity: 0.75;
  flex: none;
}

.cal__chip-text {
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
}

.cal__chip-bell {
  font-size: 11px;
  flex: none;
  color: var(--mf-warning);
}

.cal__more {
  font-size: 10px;
  color: var(--mf-text-tertiary);
  text-align: right;
  padding-right: 2px;
}
</style>
