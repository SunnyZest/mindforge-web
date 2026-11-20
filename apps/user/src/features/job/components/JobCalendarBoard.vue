<script setup lang="ts">
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Plus,
  Upload,
} from '@element-plus/icons-vue'
import { computed, onMounted, ref, watch } from 'vue'

import {
  BizError,
  type JobEventSaveDTO,
  type JobEventStatus,
  type JobEventVO,
  type JobVO,
} from '@mindforge/shared'

import { calendarApi } from '@/api/calendar'
import { jobApi } from '@/api/job'
import {
  STATUS_LABELS,
  useCalendarGridMatrix,
} from '../composables/useCalendarGridMatrix'
import InvitationImportDialog from './InvitationImportDialog.vue'
import JobCalendarDayList from './JobCalendarDayList.vue'
import JobCalendarEventDialog from './JobCalendarEventDialog.vue'
import JobCalendarMonthGrid from './JobCalendarMonthGrid.vue'

const props = defineProps<{
  /** 跟随职位页的搜索框 —— 只在本地过滤，不重新请求 */
  keyword?: string
}>()

const keywordRef = computed(() => props.keyword)
const events = ref<JobEventVO[]>([])
const jobs = ref<JobVO[]>([])
const loading = ref(false)

const dialogVisible = ref(false)
const editing = ref<JobEventVO | null>(null)
const importOpen = ref(false)

const {
  cursor,
  selectedDate,
  gridDays,
  monthLabel,
  selectedInMonth,
  filteredEvents,
  selectedEvents,
  upcomingCount,
  shiftMonth,
  goToday,
  pickDay,
  eventsOf,
  jumpToDate,
} = useCalendarGridMatrix({
  events,
  keyword: keywordRef,
})

const noJobs = computed(() => jobs.value.length === 0)

function fail(e: unknown, fallback: string): void {
  ElMessage.error(e instanceof BizError ? e.message : fallback)
}

async function load(): Promise<void> {
  loading.value = true
  try {
    const days = gridDays.value
    events.value = await calendarApi.list({
      from: days[0].key,
      to: days[days.length - 1].key,
    })
  } catch (e) {
    fail(e, '加载日程失败')
  } finally {
    loading.value = false
  }
}

async function loadJobs(): Promise<void> {
  try {
    const data = await jobApi.page({ page: 1, pageSize: 100 })
    jobs.value = data.records
  } catch {
    // 职位拉不到不影响看已有日程，静默即可
  }
}

watch(cursor, () => {
  void load()
})

function openCreate(dateKey?: string): void {
  editing.value = null
  if (dateKey) {
    selectedDate.value = dateKey
  }
  dialogVisible.value = true
}

function openEdit(ev: JobEventVO): void {
  editing.value = ev
  dialogVisible.value = true
}

function onEventSaved(eventAt: string): void {
  jumpToDate(eventAt)
  void load()
}

function toSaveDTO(ev: JobEventVO, overrides: Partial<JobEventSaveDTO> = {}): JobEventSaveDTO {
  return {
    jobId: ev.jobId,
    eventType: ev.eventType,
    title: ev.title,
    eventAt: ev.eventAt,
    durationMinutes: ev.durationMinutes,
    eventMode: ev.eventMode,
    location: ev.location,
    note: ev.note,
    status: ev.status,
    ...overrides,
  }
}

async function setStatus(ev: JobEventVO, status: JobEventStatus): Promise<void> {
  try {
    await calendarApi.update(ev.id, toSaveDTO(ev, { status }))
    ElMessage.success(`已标记为「${STATUS_LABELS[status]}」`)
    await load()
  } catch (e) {
    fail(e, '操作失败')
  }
}

async function remove(ev: JobEventVO): Promise<void> {
  try {
    await ElMessageBox.confirm(`确定删除「${ev.title}」？`, '删除日程', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    })
    await calendarApi.remove(ev.id)
    ElMessage.success('已删除')
    await load()
  } catch (e) {
    fail(e, '删除失败')
  }
}

onMounted(() => {
  void load()
  void loadJobs()
})

defineExpose({ refresh: load })
</script>

<template>
  <div v-loading="loading" class="cal">
    <!-- ---------- 顶部工具条 ---------- -->
    <div class="cal__bar">
      <div class="cal__nav">
        <el-button text :icon="ArrowLeft" aria-label="上个月" @click="shiftMonth(-1)" />
        <span class="cal__month">{{ monthLabel }}</span>
        <el-button text :icon="ArrowRight" aria-label="下个月" @click="shiftMonth(1)" />
        <el-button size="small" round @click="goToday">今天</el-button>
      </div>

      <div class="cal__meta">
        <span class="cal__count">
          <el-icon><Calendar /></el-icon>
          本屏 {{ filteredEvents.length }} 场 · 待进行 {{ upcomingCount }} 场
        </span>
        <el-button :icon="Upload" @click="importOpen = true">导入邀约</el-button>
        <el-button type="primary" :icon="Plus" @click="openCreate()">新建日程</el-button>
      </div>
    </div>

    <p v-if="noJobs" class="cal__hint">
      还没有职位 —— 日程必须挂在一个目标职位上，先去「新建职位」录入一条 JD 吧。
    </p>

    <!-- ---------- 月视图 + 当日清单 ---------- -->
    <div class="cal__body">
      <!-- 月视图网格组件 -->
      <JobCalendarMonthGrid
        :grid-days="gridDays"
        :selected-date="selectedDate"
        :events-of="eventsOf"
        @pick="pickDay"
        @edit="openEdit"
      />

      <!-- 选中日清单子组件 -->
      <JobCalendarDayList
        :selected-date="selectedDate"
        :selected-in-month="selectedInMonth"
        :events="selectedEvents"
        @create="openCreate"
        @edit="openEdit"
        @set-status="setStatus"
        @remove="remove"
      />
    </div>

    <!-- 新建 / 编辑弹窗子组件 -->
    <JobCalendarEventDialog
      v-model="dialogVisible"
      :editing="editing"
      :jobs="jobs"
      :default-date-key="selectedDate"
      @saved="onEventSaved"
    />

    <!-- 导入面试邀约弹窗 -->
    <InvitationImportDialog v-model="importOpen" :jobs="jobs" @imported="load" />
  </div>
</template>

<style scoped>
.cal__bar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.cal__nav {
  display: flex;
  gap: 4px;
  align-items: center;
}

.cal__month {
  min-width: 116px;
  font-size: var(--mf-font-md);
  font-weight: 600;
  text-align: center;
  color: var(--mf-text-primary);
}

.cal__meta {
  display: flex;
  gap: 12px;
  align-items: center;
}

.cal__count {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.cal__hint {
  margin: 0 0 12px;
  padding: 8px 12px;
  border-radius: var(--mf-radius-md);
  background: var(--mf-warning-subtle);
  color: var(--mf-warning-text);
  font-size: var(--mf-font-xs);
}

.cal__body {
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: 16px;
  align-items: start;
}

@media (max-width: 960px) {
  .cal__body {
    grid-template-columns: 1fr;
  }
}
</style>
