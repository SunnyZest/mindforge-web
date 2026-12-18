<script setup lang="ts">
import { ArrowRight, Plus } from '@element-plus/icons-vue'
import { JOB_EVENT_TYPE_LABELS, type JobEventVO } from '@mindforge/shared'

defineProps<{
  loading: boolean
  events: JobEventVO[]
  formatEventAt: (iso: string) => { date: string; time: string; today: boolean }
}>()

const emit = defineEmits<{
  go: [path: string]
}>()
</script>

<template>
  <section v-reveal="{ delay: 240, duration: 540 }" class="ws-panel">
    <header class="ws-panel__head">
      <div class="ws-panel__title">
        <h2>近期日程</h2>
        <span>14 天</span>
      </div>
      <button type="button" class="ws-text-link" @click="emit('go', '/jobs?view=calendar')">
        日历
        <el-icon><ArrowRight /></el-icon>
      </button>
    </header>

    <div v-if="loading" class="ws-schedule">
      <div v-for="i in 3" :key="i" class="ws-row-skeleton ws-row-skeleton--sm" />
    </div>

    <div v-else-if="events.length" class="ws-schedule">
      <button
        v-for="ev in events"
        :key="ev.id"
        type="button"
        class="ws-event"
        @click="emit('go', '/jobs?view=calendar')"
      >
        <span
          class="ws-event__date"
          :class="{ 'is-today': formatEventAt(ev.eventAt).today }"
        >
          {{ formatEventAt(ev.eventAt).date }}
        </span>
        <span class="ws-event__body">
          <span class="ws-event__title">{{ ev.title }}</span>
          <span class="ws-event__meta">
            {{ JOB_EVENT_TYPE_LABELS[ev.eventType] }}
            <template v-if="ev.companyName"> · {{ ev.companyName }}</template>
          </span>
        </span>
        <span class="ws-event__time">{{ formatEventAt(ev.eventAt).time }}</span>
      </button>
    </div>

    <button
      v-else
      type="button"
      class="ws-empty ws-empty--compact"
      @click="emit('go', '/jobs?view=calendar')"
    >
      <span class="ws-empty__body">
        <span class="ws-empty__title">近 14 天没有安排</span>
        <span class="ws-empty__desc">导入面试邀约，日程会自动出现在这里。</span>
      </span>
      <el-icon class="ws-empty__plus"><Plus /></el-icon>
    </button>
  </section>
</template>