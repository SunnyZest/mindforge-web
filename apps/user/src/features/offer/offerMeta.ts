import type { OfferStatus } from '@mindforge/shared'

/** 五个维度的展示配置（清晰的两字短名 + 表头悬停完整说明） */
export const SCORE_HEADS = [
  { key: 'salaryScore', label: '薪资', tooltip: '薪资包满意度（1~10 分）' },
  { key: 'techScore', label: '技术', tooltip: '技术栈发展（1~10 分）' },
  { key: 'brandScore', label: '平台', tooltip: '平台背书（1~10 分）' },
  { key: 'wlbScore', label: '作息', tooltip: '加班强度 / WLB（分越高越轻松）' },
  { key: 'commuteScore', label: '通勤', tooltip: '通勤距离（分越高越方便）' },
] as const

export const STATUS_META: Record<
  OfferStatus,
  { label: string; type: 'warning' | 'success' | 'info' }
> = {
  PENDING: { label: '考虑中', type: 'warning' },
  ACCEPTED: { label: '已接受', type: 'success' },
  DECLINED: { label: '已拒绝', type: 'info' },
}
