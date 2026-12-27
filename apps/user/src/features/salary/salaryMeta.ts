import type { SalaryConfidence } from '@mindforge/shared'

/** 下拉选项与置信度配置（表单、结果面板、历史表格共用）。 */

export const EDUCATION_OPTIONS = ['大专', '本科', '硕士', '博士']
export const COMPANY_OPTIONS = ['大厂', '中厂', '创业', '国企', '外企']

export interface ConfidenceMeta {
  label: string
  type: 'success' | 'warning' | 'info'
  hint: string
}

export const CONFIDENCE_META: Record<SalaryConfidence, ConfidenceMeta> = {
  HIGH: {
    label: '较高',
    type: 'success',
    hint: '常见城市 + 常见岗位 + 常规年限，区间参考价值相对高',
  },
  MEDIUM: {
    label: '一般',
    type: 'warning',
    hint: '城市或岗位不在常见组合里，区间可能偏宽',
  },
  LOW: {
    label: '较低',
    type: 'info',
    hint: '城市与岗位都少见，这个区间只能当数量级参考',
  },
}

/** 用户按「万」填，提交时换成元 —— 后端只认元；空值 / 非正数不传 */
export function toYuan(wan: number | null): number | undefined {
  return wan === null || wan <= 0 ? undefined : Math.round(wan * 10000)
}

/** 月薪展示：元 → K */
export function moneyK(value: number | null): string {
  return value === null ? '--' : `${(value / 1000).toFixed(1)}K`
}

/** 年包展示：元 → 万 */
export function moneyWan(value: number | null): string {
  return value === null ? '--' : `${(value / 10000).toFixed(1)} 万`
}
