import { ref } from 'vue'
import { describe, expect, it } from 'vitest'

import {
  JOB_EVENT_MODE_LABELS,
  JOB_EVENT_TYPE_LABELS,
  type JobEventVO,
} from '@mindforge/shared'

import {
  MODE_OPTIONS,
  STATUS_LABELS,
  STATUS_OPTIONS,
  TYPE_OPTIONS,
  remindTitle,
  timeOf,
  toDateKey,
  useCalendarGridMatrix,
} from './useCalendarGridMatrix'

function makeEvent(overrides: Partial<JobEventVO> = {}): JobEventVO {
  return {
    id: 'ev-1',
    jobId: 'job-1',
    jobTitle: 'Java 后端',
    companyName: '字节跳动',
    applicationStage: 'APPLIED',
    eventType: 'INTERVIEW_1',
    title: '一面',
    eventAt: '2026-12-20T14:00:00',
    endAt: null,
    durationMinutes: 60,
    eventMode: 'ONLINE',
    location: null,
    note: null,
    status: 'PENDING',
    remindedAt: null,
    createdAt: '2026-12-01T10:00:00',
    updatedAt: '2026-12-01T10:00:00',
    ...overrides,
  }
}

/** 今天 / 相对今天 offset 天的 YYYY-MM-DD */
function dayKey(offsetDays = 0): string {
  const now = new Date()
  return toDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetDays))
}

describe('useCalendarGridMatrix（求职日历）', () => {
  describe('纯函数与选项表', () => {
    it('toDateKey 补零；timeOf 取 HH:mm 且对短串兜底为空', () => {
      expect(toDateKey(new Date(2026, 0, 5))).toBe('2026-01-05')
      expect(toDateKey(new Date(2026, 11, 27))).toBe('2026-12-27')
      expect(timeOf('2026-12-20T14:05:00')).toBe('14:05')
      expect(timeOf('2026-12-20')).toBe('')
    })

    it('remindTitle：已发提醒才有文案，未发返回 undefined', () => {
      expect(remindTitle(makeEvent())).toBeUndefined()
      expect(remindTitle(makeEvent({ remindedAt: '2026-12-19T09:30:00' }))).toBe(
        '已发送邮件提醒：2026-12-19 09:30:00',
      )
    })

    it('选项表从后端标签常量派生，不会各写一份', () => {
      expect(TYPE_OPTIONS.map((o) => o.value)).toEqual(
        Object.keys(JOB_EVENT_TYPE_LABELS),
      )
      expect(TYPE_OPTIONS.find((o) => o.value === 'INTERVIEW_1')?.label).toBe('一面')
      expect(MODE_OPTIONS.map((o) => o.value)).toEqual(Object.keys(JOB_EVENT_MODE_LABELS))
      expect(STATUS_OPTIONS.map((o) => o.value)).toEqual(Object.keys(STATUS_LABELS))
      expect(STATUS_LABELS).toEqual({ PENDING: '待进行', DONE: '已完成', CANCELLED: '已取消' })
    })
  })

  describe('月历网格', () => {
    it('固定 42 格、从周一排起、日期连续、当月天数与今天标记正确', () => {
      const matrix = useCalendarGridMatrix({ events: ref([]) })
      const days = matrix.gridDays.value
      const now = new Date()

      expect(days).toHaveLength(42)
      expect(new Date(`${days[0].key}T00:00:00`).getDay()).toBe(1)
      for (let i = 1; i < days.length; i++) {
        const prev = new Date(`${days[i - 1].key}T00:00:00`).getTime()
        const cur = new Date(`${days[i].key}T00:00:00`).getTime()
        expect(cur - prev).toBe(86_400_000)
      }
      expect(days[0].isWeekend).toBe(false)

      const inMonthDays = days.filter((d) => d.inMonth)
      const expectedDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
      expect(inMonthDays).toHaveLength(expectedDays)
      expect(inMonthDays[0].day).toBe(1)
      expect(inMonthDays[inMonthDays.length - 1].day).toBe(expectedDays)

      const todayCells = days.filter((d) => d.isToday)
      expect(todayCells).toHaveLength(1)
      expect(todayCells[0].key).toBe(toDateKey(now))

      const weekendCells = days.filter((d) => d.isWeekend)
      expect(weekendCells.length).toBeGreaterThanOrEqual(10)
      for (const cell of weekendCells) {
        expect([0, 6]).toContain(new Date(`${cell.key}T00:00:00`).getDay())
      }
    })

    it('monthLabel 与 shiftMonth 跨年正确，游标始终停在 1 号', () => {
      const matrix = useCalendarGridMatrix({ events: ref([]) })
      matrix.cursor.value = new Date(2026, 11, 1)

      expect(matrix.monthLabel.value).toBe('2026 年 12 月')

      matrix.shiftMonth(1)
      expect(matrix.monthLabel.value).toBe('2027 年 1 月')
      expect(matrix.cursor.value.getDate()).toBe(1)

      matrix.shiftMonth(-1)
      expect(matrix.monthLabel.value).toBe('2026 年 12 月')

      matrix.shiftMonth(-12)
      expect(matrix.monthLabel.value).toBe('2025 年 12 月')
      expect(matrix.cursor.value.getDate()).toBe(1)
    })

    it('goToday 回到当月并把选中日设为今天', () => {
      const matrix = useCalendarGridMatrix({ events: ref([]) })
      matrix.cursor.value = new Date(2020, 0, 1)
      matrix.selectedDate.value = '2020-01-15'

      matrix.goToday()

      const now = new Date()
      expect(matrix.cursor.value.getFullYear()).toBe(now.getFullYear())
      expect(matrix.cursor.value.getMonth()).toBe(now.getMonth())
      expect(matrix.selectedDate.value).toBe(matrix.todayKey)
      expect(matrix.selectedInMonth.value).toBe(true)
    })
  })

  describe('事件筛选与选中日', () => {
    it('事件按天分组；选中日默认今天，pickDay 切换后 selectedEvents 随之变化', () => {
      const today = dayKey(0)
      const tomorrow = dayKey(1)
      const events = ref<JobEventVO[]>([
        makeEvent({ id: 'e1', eventAt: `${today}T09:00:00`, title: '今天上午' }),
        makeEvent({ id: 'e2', eventAt: `${today}T15:00:00`, title: '今天下午' }),
        makeEvent({ id: 'e3', eventAt: `${tomorrow}T10:00:00`, title: '明天' }),
      ])
      const matrix = useCalendarGridMatrix({ events })

      expect(matrix.selectedDate.value).toBe(today)
      expect(matrix.selectedEvents.value.map((e) => e.id)).toEqual(['e1', 'e2'])
      expect(matrix.eventsByDay.value.size).toBe(2)

      matrix.pickDay(tomorrow)
      expect(matrix.selectedEvents.value.map((e) => e.id)).toEqual(['e3'])

      matrix.pickDay('2030-01-01')
      expect(matrix.selectedEvents.value).toEqual([])
      expect(matrix.eventsOf(today).map((e) => e.id)).toEqual(['e1', 'e2'])
      expect(matrix.eventsOf('2030-01-01')).toEqual([])
    })

    it('keyword 过滤标题 / 公司 / 职位（忽略大小写与首尾空白），并按过滤后的集合分组', () => {
      const today = dayKey(0)
      const events = ref<JobEventVO[]>([
        makeEvent({
          id: 'e1',
          eventAt: `${today}T09:00:00`,
          title: '技术一面',
          companyName: '字节跳动',
          jobTitle: 'Java 后端',
        }),
        makeEvent({
          id: 'e2',
          eventAt: `${today}T11:00:00`,
          title: 'HR 面',
          companyName: 'Tencent',
          jobTitle: 'Go 开发',
        }),
      ])
      const keyword = ref('')
      const matrix = useCalendarGridMatrix({ events, keyword })

      expect(matrix.filteredEvents.value).toHaveLength(2)

      keyword.value = '字节'
      expect(matrix.filteredEvents.value.map((e) => e.id)).toEqual(['e1'])
      expect(matrix.eventsByDay.value.get(today)?.map((e) => e.id)).toEqual(['e1'])

      keyword.value = '  java  '
      expect(matrix.filteredEvents.value.map((e) => e.id)).toEqual(['e1'])

      keyword.value = 'tencent'
      expect(matrix.filteredEvents.value.map((e) => e.id)).toEqual(['e2'])

      keyword.value = '   '
      expect(matrix.filteredEvents.value).toHaveLength(2)

      keyword.value = '不存在的公司'
      expect(matrix.filteredEvents.value).toEqual([])
      expect(matrix.eventsByDay.value.size).toBe(0)
    })

    it('upcomingCount 只数今天及以后、状态为 PENDING 的事件', () => {
      const events = ref<JobEventVO[]>([
        makeEvent({ id: 'today-pending', eventAt: `${dayKey(0)}T09:00:00`, status: 'PENDING' }),
        makeEvent({ id: 'tomorrow-pending', eventAt: `${dayKey(1)}T09:00:00`, status: 'PENDING' }),
        makeEvent({ id: 'yesterday-pending', eventAt: `${dayKey(-1)}T09:00:00`, status: 'PENDING' }),
        makeEvent({ id: 'today-done', eventAt: `${dayKey(0)}T10:00:00`, status: 'DONE' }),
        makeEvent({ id: 'future-cancelled', eventAt: `${dayKey(2)}T10:00:00`, status: 'CANCELLED' }),
      ])
      const matrix = useCalendarGridMatrix({ events })

      expect(matrix.upcomingCount.value).toBe(2)
    })

    it('jumpToDate：同时移动选中日与月份，并标记 selectedInMonth', () => {
      const events = ref<JobEventVO[]>([
        makeEvent({ id: 'far', eventAt: '2027-02-15T09:00:00', title: '线下面试' }),
      ])
      const matrix = useCalendarGridMatrix({ events })

      matrix.jumpToDate('2027-02-15T09:00:00')

      expect(matrix.selectedDate.value).toBe('2027-02-15')
      expect(matrix.monthLabel.value).toBe('2027 年 2 月')
      expect(matrix.selectedInMonth.value).toBe(true)
      expect(matrix.selectedEvents.value.map((e) => e.id)).toEqual(['far'])

      // 手动改成别的月份的日子：选中日不在当前展示月
      matrix.pickDay('2027-03-01')
      expect(matrix.selectedInMonth.value).toBe(false)
    })
  })
})
