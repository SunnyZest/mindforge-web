import { computed, ref, type ComputedRef, type Ref } from 'vue'
import {
  JOB_EVENT_MODE_LABELS,
  JOB_EVENT_TYPE_LABELS,
  type JobEventMode,
  type JobEventStatus,
  type JobEventType,
  type JobEventVO,
} from '@mindforge/shared'
import { formatDateTime } from '@/utils/format'

export interface CalendarGridDay {
  key: string
  day: number
  inMonth: boolean
  isToday: boolean
  isWeekend: boolean
}

export const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日'] as const

export const TYPE_TONE: Record<JobEventType, string> = {
  WRITTEN_TEST: 'var(--mf-primary)',
  INTERVIEW_1: 'var(--mf-indigo)',
  INTERVIEW_2: 'var(--mf-ai)',
  HR: 'var(--mf-accent)',
  OFFER_TALK: 'var(--mf-success)',
  OTHER: 'var(--mf-text-tertiary)',
}

export const STATUS_LABELS: Record<JobEventStatus, string> = {
  PENDING: '待进行',
  DONE: '已完成',
  CANCELLED: '已取消',
}

export const TYPE_OPTIONS = (Object.keys(JOB_EVENT_TYPE_LABELS) as JobEventType[]).map((value) => ({
  value,
  label: JOB_EVENT_TYPE_LABELS[value],
}))

export const MODE_OPTIONS = (Object.keys(JOB_EVENT_MODE_LABELS) as JobEventMode[]).map((value) => ({
  value,
  label: JOB_EVENT_MODE_LABELS[value],
}))

export const STATUS_OPTIONS = (Object.keys(STATUS_LABELS) as JobEventStatus[]).map((value) => ({
  value,
  label: STATUS_LABELS[value],
}))

export function toDateKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

export function timeOf(iso: string): string {
  return iso.length >= 16 ? iso.slice(11, 16) : ''
}

export function remindTitle(ev: JobEventVO): string | undefined {
  return ev.remindedAt ? `已发送邮件提醒：${formatDateTime(ev.remindedAt)}` : undefined
}

export interface UseCalendarGridMatrixOptions {
  events: Ref<JobEventVO[]>
  keyword?: Ref<string | undefined> | ComputedRef<string | undefined>
}

export function useCalendarGridMatrix(options: UseCalendarGridMatrixOptions) {
  const { events, keyword } = options

  const today = new Date()
  const todayKey = toDateKey(today)

  /** 当前显示的月份（取该月 1 号） */
  const cursor = ref(new Date(today.getFullYear(), today.getMonth(), 1))
  const selectedDate = ref(todayKey)

  /**
   * 固定 6 行 × 7 列 = 42 格，从当月 1 号所在周的周一开始。
   */
  const gridDays = computed<CalendarGridDay[]>(() => {
    const y = cursor.value.getFullYear()
    const m = cursor.value.getMonth()
    const first = new Date(y, m, 1)
    const offset = (first.getDay() + 6) % 7 // 周一 = 0
    const start = new Date(y, m, 1 - offset)

    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
      const key = toDateKey(d)
      return {
        key,
        day: d.getDate(),
        inMonth: d.getMonth() === m,
        isToday: key === todayKey,
        isWeekend: d.getDay() === 0 || d.getDay() === 6,
      }
    })
  })

  const monthLabel = computed(
    () => `${cursor.value.getFullYear()} 年 ${cursor.value.getMonth() + 1} 月`,
  )

  const selectedInMonth = computed(() => {
    const [y, m] = selectedDate.value.split('-').map(Number)
    return y === cursor.value.getFullYear() && m === cursor.value.getMonth() + 1
  })

  const filteredEvents = computed(() => {
    const kw = (keyword?.value ?? '').trim().toLowerCase()
    if (!kw) return events.value
    return events.value.filter(
      (e) =>
        e.title.toLowerCase().includes(kw) ||
        (e.companyName ?? '').toLowerCase().includes(kw) ||
        (e.jobTitle ?? '').toLowerCase().includes(kw),
    )
  })

  const eventsByDay = computed(() => {
    const map = new Map<string, JobEventVO[]>()
    for (const ev of filteredEvents.value) {
      const key = ev.eventAt.slice(0, 10)
      const list = map.get(key)
      if (list) {
        list.push(ev)
      } else {
        map.set(key, [ev])
      }
    }
    return map
  })

  const selectedEvents = computed(() => eventsByDay.value.get(selectedDate.value) ?? [])

  const upcomingCount = computed(
    () =>
      filteredEvents.value.filter((e) => e.status === 'PENDING' && e.eventAt.slice(0, 10) >= todayKey)
        .length,
  )

  function shiftMonth(delta: number): void {
    cursor.value = new Date(cursor.value.getFullYear(), cursor.value.getMonth() + delta, 1)
  }

  function goToday(): void {
    cursor.value = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
    selectedDate.value = todayKey
  }

  function pickDay(key: string): void {
    selectedDate.value = key
  }

  function eventsOf(key: string): JobEventVO[] {
    return eventsByDay.value.get(key) ?? []
  }

  function jumpToDate(dateStr: string): void {
    selectedDate.value = dateStr.slice(0, 10)
    cursor.value = new Date(
      Number(dateStr.slice(0, 4)),
      Number(dateStr.slice(5, 7)) - 1,
      1,
    )
  }

  return {
    todayKey,
    cursor,
    selectedDate,
    gridDays,
    monthLabel,
    selectedInMonth,
    filteredEvents,
    eventsByDay,
    selectedEvents,
    upcomingCount,
    shiftMonth,
    goToday,
    pickDay,
    eventsOf,
    jumpToDate,
  }
}
