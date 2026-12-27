import { computed, ref, toValue, watch, type MaybeRefOrGetter } from 'vue'

import type { CareLineVO } from '@mindforge/shared'

/**
 * 首页关怀语的轮换逻辑。
 *
 * 后端会按「此刻时段 + 星期 + 明天天气」给出候选池；这里负责：
 *   1. 每次进入页面从候选池里随机挑一条，并避开最近说过的 3 条（存在 localStorage），
 *      这样频繁刷新也不会连着看到同一句；
 *   2. 用户点「换一句」时立刻换一条；
 *   3. 接口未就绪 / 旧版后端没带候选池时，退回内置兜底句库，降级态也有变化。
 */
export const FALLBACK_CARE_LINES: CareLineVO[] = [
  { id: 'fb01', title: '今天辛苦了', sub: '路虽长远，行则将至。' },
  { id: 'fb02', title: '慢慢来，比较快', sub: '不必每一步都走得漂亮，走下去就好。' },
  { id: 'fb03', title: '喝口水吧', sub: '忙归忙，别把照顾自己排在最后。' },
  { id: 'fb04', title: '允许自己歇一会儿', sub: '休息不是偷懒，是为了走得更稳。' },
  { id: 'fb05', title: '走好眼前这一步', sub: '路是一步一步变清楚的，不用一次看清全程。' },
  { id: 'fb06', title: '先完成，再完美', sub: '很多事做着做着，就有了答案。' },
  { id: 'fb07', title: '抬头看看远处', sub: '别一直盯着屏幕，眼睛也需要放个假。' },
  { id: 'fb08', title: '相信自己的节奏', sub: '有人走得快，有人走得远，你按自己的来。' },
]

const RECENT_KEY = 'mf_care_line_recent_v1'
const RECENT_LIMIT = 3

function readRecent(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

function persistRecent(ids: string[]): void {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(ids.slice(0, RECENT_LIMIT)))
  } catch {
    // 隐私模式 / 存储已满：不记录即可，本次会话内仍用内存里的 recent 避免重复
  }
}

/**
 * 纯函数挑选：优先避开 recentIds；全部都最近说过时退回整池随机。
 * random 可注入，方便单测稳定断言。
 */
export function pickCareLine(
  pool: CareLineVO[],
  recentIds: string[] = [],
  random: () => number = Math.random,
): CareLineVO {
  const source = pool.length > 0 ? pool : FALLBACK_CARE_LINES
  const fresh = source.filter((line) => !recentIds.includes(line.id))
  const candidates = fresh.length > 0 ? fresh : source
  const raw = Math.floor(random() * candidates.length)
  const index = Number.isFinite(raw) ? Math.min(Math.max(raw, 0), candidates.length - 1) : 0
  return candidates[index]
}

/**
 * 组件用的响应式包装：候选池变化时（例如天气数据从无到有）自动换到池子里的句子。
 */
export function useCareLine(pool: MaybeRefOrGetter<CareLineVO[] | null | undefined>) {
  const source = computed<CareLineVO[]>(() => {
    const incoming = toValue(pool)
    return incoming && incoming.length > 0 ? incoming : FALLBACK_CARE_LINES
  })
  const line = ref<CareLineVO>(FALLBACK_CARE_LINES[0])
  const recent = ref<string[]>(readRecent())
  const hasChoices = computed(() => source.value.length > 1)

  function choose(): void {
    // 兜底句库里的 id 不带进真实候选池的记录，避免占掉「最近 3 条」的名额
    const poolIds = new Set(source.value.map((item) => item.id))
    const usableRecent = recent.value.filter((id) => poolIds.has(id))
    const picked = pickCareLine(source.value, usableRecent)
    line.value = picked
    recent.value = [picked.id, ...usableRecent.filter((item) => item !== picked.id)].slice(
      0,
      RECENT_LIMIT,
    )
    persistRecent(recent.value)
  }

  choose()
  watch(
    () => source.value.map((item) => item.id).join('|'),
    () => choose(),
  )

  return { line, hasChoices, next: choose }
}
