import { onMounted, onUnmounted, ref, type Ref } from 'vue'

/**
 * 当前时间。页面上的问候语、日期和「明天 / 后天」都从它派生。
 *
 * ⚠️ 不能在 computed 里直接 new Date()：computed 没有响应式依赖，
 *    页面开着跨过 18:00 或零点时不会重算，问候语会一直停在打开页面那一刻。
 */
export function useNow(intervalMs = 30_000): Ref<Date> {
  const now = ref(new Date())
  let timer: number | undefined

  const tick = (): void => {
    now.value = new Date()
  }

  const onVisibilityChange = (): void => {
    if (document.visibilityState === 'visible') tick()
  }

  onMounted(() => {
    tick()
    timer = window.setInterval(tick, intervalMs)
    document.addEventListener('visibilitychange', onVisibilityChange)
  })

  onUnmounted(() => {
    if (timer !== undefined) window.clearInterval(timer)
    document.removeEventListener('visibilitychange', onVisibilityChange)
  })

  return now
}

export function greetingFor(date: Date): string {
  const hour = date.getHours()
  if (hour < 6) return '夜深了'
  if (hour < 9) return '早上好'
  if (hour < 12) return '上午好'
  if (hour < 14) return '中午好'
  if (hour < 18) return '下午好'
  return '晚上好'
}

export function formatToday(date: Date): string {
  const weekday = ['日', '一', '二', '三', '四', '五', '六'][date.getDay()]
  return `${date.getMonth() + 1} 月 ${date.getDate()} 日 · 周${weekday}`
}

/** 把日期差转成用户一眼能懂的标签：今天 / 明天 / 后天 / 12/5 */
export function relativeDayLabel(target: Date, now: Date): string {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const end = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime()
  const diffDays = Math.round((end - start) / 86_400_000)

  if (diffDays === 0) return '今天'
  if (diffDays === 1) return '明天'
  if (diffDays === 2) return '后天'
  return `${target.getMonth() + 1}/${target.getDate()}`
}
