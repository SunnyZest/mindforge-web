/**
 * 用户端：Offer 对比。
 *
 * 从原 `types.ts` 按业务域拆出；对外仍由 `types/index.ts` 统一导出，
 * 使用方继续 `import type { ... } from '@mindforge/shared'`。
 */

// ---------- 用户端：Offer 对比（五维打分表）----------

/** Offer 状态：考虑中 / 已接受 / 已拒绝 */
export type OfferStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED'

/** 五个维度的 key（后端刻意用英文短名，中文标签由前端映射） */
export type OfferDimension = 'salary' | 'tech' | 'brand' | 'wlb' | 'commute'

export interface OfferVO {
  id: string
  /** 关联的职位 id（从投递看板导入时带上），可空 */
  jobId: string | null
  companyName: string
  positionName: string | null
  /** 年薪（万元）。只用于展示参考，不参与算分 */
  salaryAnnual: number | null
  salaryScore: number
  techScore: number
  brandScore: number
  /** 加班强度评分，分越高越轻松 */
  wlbScore: number
  /** 通勤距离评分，分越高越方便 */
  commuteScore: number
  /** 各维度打分的理由（JSON 字符串，前端自行 parse） */
  dimensionNotes: string | null
  status: OfferStatus
  createdAt: string
  updatedAt: string
}

/** 五个维度的评分，1~10。创建时必填，修改时可只传要改的维度 */
export interface OfferScoreInput {
  salaryScore: number
  techScore: number
  brandScore: number
  wlbScore: number
  commuteScore: number
}

export interface OfferCreateDTO extends OfferScoreInput {
  /** 可空（从投递看板导入时带上） */
  jobId?: string
  companyName: string
  positionName?: string
  salaryAnnual?: number
  dimensionNotes?: string
}

export interface OfferUpdateDTO {
  companyName?: string
  positionName?: string
  salaryAnnual?: number
  /** 只传要改的维度，未传的保持不变 */
  salaryScore?: number
  techScore?: number
  brandScore?: number
  wlbScore?: number
  commuteScore?: number
  dimensionNotes?: string
}

export interface OfferStatusDTO {
  status: OfferStatus
}

export interface OfferCompareDTO {
  /** 要比对的 Offer id，2~5 个 */
  offerIds: string[]
  /**
   * 五个维度的权重，0-100（前端滑块直接用这个量纲）。
   * 全不传 = 五维等权；传了部分就按传的算（未传的按 0）；全 0 会 40001。
   */
  salaryWeight?: number
  techWeight?: number
  brandWeight?: number
  wlbWeight?: number
  commuteWeight?: number
}

export interface OfferCompareItemVO {
  offerId: string
  companyName: string
  positionName: string | null
  salaryAnnual: number | null
  status: OfferStatus
  salaryScore: number
  techScore: number
  brandScore: number
  wlbScore: number
  commuteScore: number
  /** 加权总分，0-10 */
  totalScore: number
  /** 排名，从 1 开始（同分并列同名次） */
  rank: number
  /** 这家在哪些维度并列最优（维度英文名列表） */
  bestDimensions: OfferDimension[]
}

export interface OfferCompareVO {
  offerIds: string[]
  /** 归一化后的权重（五个加起来 = 1），可直接展示占比 */
  weights: Record<OfferDimension, number>
  /** 已按加权总分从高到低排好序 */
  offers: OfferCompareItemVO[]
  /** 各维度的最优 Offer（并列时多个），key 是维度英文名 */
  bestByDimension: Record<OfferDimension, string[]>
  /** 一句话决策建议，可直接展示 */
  recommendation: string
}

export interface OfferQuery {
  page?: number
  pageSize?: number
  /** 匹配公司名 / 岗位名 */
  keyword?: string
  status?: OfferStatus
  /** 排序字段白名单：companyName | salaryAnnual | createdAt | updatedAt */
  sortBy?: 'companyName' | 'salaryAnnual' | 'createdAt' | 'updatedAt'
  sortOrder?: 'asc' | 'desc'
}
