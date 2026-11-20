<script setup lang="ts">
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Calendar,
  Check,
  Clock,
  Delete,
  Edit,
  Location,
  Plus,
  Upload,
  VideoCamera,
} from '@element-plus/icons-vue'
import { computed, onMounted, ref, watch } from 'vue'

import {
  BizError,
  JOB_EVENT_MODE_LABELS,
  JOB_EVENT_TYPE_LABELS,
  type JobEventSaveDTO,
  type JobEventStatus,
  type JobEventVO,
  type JobVO,
} from '@mindforge/shared'

import { calendarApi } from '@/api/calendar'
import { jobApi } from '@/api/job'
import InvitationImportDialog from '@/features/job/components/InvitationImportDialog.vue'
import {
  STATUS_LABELS,
  TYPE_TONE,
  WEEKDAYS,
  remindTitle,
  timeOf,
  useCalendarGridMatrix,
} from '../composables/useCalendarGridMatrix'
import JobCalendarEventDialog from './JobCalendarEventDialog.vue'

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
          @click="pickDay(d.key)"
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
              @click.stop="openEdit(ev)"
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

      <!-- ---------- 选中日清单 ---------- -->
      <aside class="cal__side">
        <header class="cal__side-head">
          <div>
            <h4 class="cal__side-title">
              {{ selectedDate }}
              <em v-if="!selectedInMonth" class="cal__side-off">非本月</em>
            </h4>
            <p class="cal__side-sub">{{ selectedEvents.length }} 场安排</p>
          </div>
          <el-button text :icon="Plus" @click="openCreate(selectedDate)">加一场</el-button>
        </header>

        <el-empty
          v-if="selectedEvents.length === 0"
          description="这天没有安排"
          :image-size="72"
        />

        <ul v-else class="cal__list">
          <li
            v-for="ev in selectedEvents"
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
                @click="setStatus(ev, 'DONE')"
              >
                完成
              </el-button>
              <el-button
                v-if="ev.status === 'PENDING'"
                size="small"
                text
                @click="setStatus(ev, 'CANCELLED')"
              >
                取消
              </el-button>
              <el-button
                v-else
                size="small"
                text
                @click="setStatus(ev, 'PENDING')"
              >
                恢复待进行
              </el-button>
              <el-button size="small" text :icon="Edit" @click="openEdit(ev)">编辑</el-button>
              <el-button size="small" text type="danger" :icon="Delete" @click="remove(ev)">
                删除
              </el-button>
            </div>
          </li>
        </ul>
      </aside>
    </div>

    <!-- 新建 / 编辑弹窗 -->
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
/* ---------- 顶部工具条 ---------- */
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
  background: var(--mf-bg-subtle);
  color: var(--mf-text-secondary);
  font-size: var(--mf-font-xs);
}

/* ---------- 主体双栏 ---------- */
.cal__body {
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: 16px;
}

@media (max-width: 1024px) {
  .cal__body {
    grid-template-columns: 1fr;
  }
}

/* ---------- 月网格 ---------- */
.cal__grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 6px;
  user-select: none;
}

.cal__weekday {
  text-align: center;
  font-size: var(--mf-font-xs);
  font-weight: 600;
  color: var(--mf-text-tertiary);
  padding: 4px 0;
}

.cal__cell {
  position: relative;
  min-height: 84px;
  padding: 6px;
  border-radius: var(--mf-radius-md);
  border: 1px solid var(--mf-glass-border-soft);
  background: var(--mf-glass-card);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  transition:
    border-color var(--mf-duration-fast) var(--mf-ease-out),
    background var(--mf-duration-fast) var(--mf-ease-out);
}

.cal__cell:hover {
  border-color: var(--mf-primary);
}

.cal__cell--out {
  opacity: 0.38;
}

.cal__cell--weekend {
  background: color-mix(in srgb, var(--mf-bg-subtle) 60%, transparent);
}

.cal__cell--active {
  border-color: var(--mf-primary);
  background: color-mix(in srgb, var(--mf-primary-subtle) 30%, var(--mf-glass-card));
}

.cal__cell--today .cal__daynum span {
  font-weight: 700;
  color: var(--mf-primary);
}

.cal__daynum {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
  margin-bottom: 4px;
}

.cal__today-tag {
  font-size: 10px;
  padding: 0 4px;
  border-radius: var(--mf-radius-pill);
  background: var(--mf-primary);
  color: #fff;
  line-height: 14px;
}

.cal__chips {
  display: flex;
  flex-direction: column;
  gap: 3px;
  flex: 1;
  min-height: 0;
}

.cal__chip {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 2px 4px;
  border-radius: 4px;
  background: color-mix(in srgb, var(--tone) 14%, var(--mf-glass-card));
  border-left: 2px solid var(--tone);
  font-size: 11px;
  line-height: 14px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  cursor: pointer;
}

.cal__chip:hover {
  filter: brightness(1.08);
}

.cal__chip--done {
  opacity: 0.55;
  text-decoration: line-through;
}

.cal__chip--cancelled {
  opacity: 0.4;
  filter: grayscale(1);
}

.cal__chip-time {
  font-family: var(--mf-font-mono, ui-monospace, monospace);
  font-size: 10px;
  color: var(--mf-text-secondary);
  flex-shrink: 0;
}

.cal__chip-text {
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--mf-text-primary);
  font-weight: 500;
}

.cal__chip-bell {
  margin-left: auto;
  font-size: 11px;
  color: #ff9500;
  flex-shrink: 0;
}

.cal__more {
  margin-top: auto;
  font-size: 10px;
  color: var(--mf-text-tertiary);
  text-align: right;
  padding-right: 2px;
}

/* ---------- 选中日清单 ---------- */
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
  color: #ff9500;
  background: rgb(255 149 0 / 12%);
  border: 1px solid rgb(255 149 0 / 30%);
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
