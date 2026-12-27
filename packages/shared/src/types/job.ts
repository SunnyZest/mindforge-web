/**
 * 用户端：目标职位与看板。
 *
 * 从原 `types.ts` 按业务域拆出；对外仍由 `types/index.ts` 统一导出，
 * 使用方继续 `import type { ... } from '@mindforge/shared'`。
 */

import type { PageQuery } from './common'
import type { ResumeParseStatus, SkillType } from './resume'

// ============================================================================
//  用户端 —— 职位 JD
//  同样是对着源码核过的：Java 的 pojo/vo/JobVO、JobDetailVO、
//  pojo/dto/JobCreateDTO、JobUpdateDTO；Python 的 app/services/job.py 的 _normalize()
// ============================================================================

/** 职位技能（Python `_normalize_skills`） */
export interface JobSkill {
  name: string
  type: SkillType | null
  /**
   * 保留 JD 原话（「精通」「熟悉」「了解」），**不做标准化** ——
   * 招聘方的用词本身就是信息，换算是丢信息。
   */
  requiredLevel: string | null
  /**
   * 是不是硬性要求。
   * ⚠️ JD 里没写「必须」的一律按加分项处理（false）—— 后端定的默认值。
   */
  required: boolean
}

/** 结构化后的职位 JD（`job.structured_json` 列的 JSON） */
export interface StructuredJob {
  title: string | null
  companyName: string | null
  location: string | null
  /** 经验要求，保留原文表述（「3-5 年」「不限」） */
  experienceRequired: string | null
  /** 学历要求，同上 */
  educationRequired: string | null
  summary: string | null
  /** 岗位职责 */
  responsibilities: string[]
  skills: JobSkill[]
  /** 福利待遇 */
  benefits: string[]
}

/** 职位投递阶段标准编码 */
export type JobApplicationStage =
  'WISHLIST' | 'APPLIED' | 'SCREENING' | 'INTERVIEW_1' | 'INTERVIEW_2' | 'HR' | 'OFFER' | 'REJECTED'

/** 职位列表行（Java 的 `JobVO`） */
export interface JobVO {
  id: string
  title: string
  companyName: string | null
  location: string | null
  experienceRequired: string | null
  educationRequired: string | null
  parseStatus: ResumeParseStatus
  applicationStage?: JobApplicationStage
  linkedResumeId?: string | null
  salaryOffer?: string | null
  nextActionAt?: string | null
  crmNotes?: string | null
  status: number
  createdAt: string | null
  updatedAt: string | null
}

/** 职位详情（Java 的 `JobDetailVO`）—— 比列表多 rawContent / structuredJson / sourceUrl */
export interface JobDetailVO {
  id: string
  title: string
  companyName: string | null
  location: string | null
  sourceUrl: string | null
  experienceRequired: string | null
  educationRequired: string | null
  /** JD 原文 —— 「左原文 / 右结构化」对照的左半边 */
  rawContent: string | null
  structuredJson: StructuredJob | null
  parseStatus: ResumeParseStatus
  applicationStage?: JobApplicationStage
  linkedResumeId?: string | null
  salaryOffer?: string | null
  nextActionAt?: string | null
  crmNotes?: string | null
  errorMessage: string | null
  status: number
  createdAt: string | null
  updatedAt: string | null
}

/**
 * 创建职位（Java 的 `JobCreateDTO`）。
 * 长度上限照抄后端的 @Size，前端先挡一道给个清楚的提示。
 */
export interface JobCreateDTO {
  /** 必填，最长 255 */
  title: string
  companyName?: string
  location?: string
  /** 最长 1000 */
  sourceUrl?: string
  /** 最长 128 */
  experienceRequired?: string
  /** 最长 128 */
  educationRequired?: string
  /** 必填 —— JD 正文，解析就是拿它去跑模型 */
  jobDescription: string
}

/**
 * 修改职位（Java 的 `JobUpdateDTO`）。
 * ⚠️ 和 Create 的区别：**没有必填项**，另外多了 `status` 与求职 CRM 字段。
 *    后端是「传了才改」的语义。
 * ⚠️ `nextActionAt` 传 null 是「不修改」，不是「清空」——要清空必须传 `clearNextActionAt: true`。
 */
export interface JobUpdateDTO {
  title?: string
  companyName?: string
  location?: string
  sourceUrl?: string
  experienceRequired?: string
  educationRequired?: string
  jobDescription?: string
  applicationStage?: JobApplicationStage
  linkedResumeId?: string | null
  salaryOffer?: string | null
  /** 有值时直接覆盖；要清空请用 clearNextActionAt */
  nextActionAt?: string | null
  /** 显式清空待办提醒（nextActionAt 有值时以 nextActionAt 为准） */
  clearNextActionAt?: boolean
  crmNotes?: string | null
  status?: number
}

/** 职位列表查询 */
export type JobQuery = PageQuery

/** 求职投递看板卡片项（Java 的 `JobKanbanCardVO`） */
export interface JobKanbanCardVO {
  id: string
  title: string
  companyName: string | null
  location: string | null
  experienceRequired: string | null
  educationRequired: string | null
  parseStatus: ResumeParseStatus
  applicationStage: JobApplicationStage
  linkedResumeId: string | null
  linkedResumeName: string | null
  salaryOffer: string | null
  nextActionAt: string | null
  crmNotes: string | null
  matchScore: number | null
  interviewCount: number
  bestInterviewScore: number | null
  createdAt: string | null
  updatedAt: string | null
}

/** 求职投递看板单列数据（Java 的 `JobKanbanColumnVO`） */
export interface JobKanbanColumnVO {
  stage: JobApplicationStage
  title: string
  count: number
  cards: JobKanbanCardVO[]
}

/** 求职投递看板顶部统计概览（Java 的 `JobKanbanStatsVO`） */
export interface JobKanbanStatsVO {
  totalTracked: number
  appliedCount: number
  interviewingCount: number
  offerCount: number
  upcomingScheduleCount: number
}

/** 快速拖拽/变更职位投递阶段请求（Java 的 `JobStageUpdateDTO`） */
export interface JobStageUpdateDTO {
  stage: JobApplicationStage
}

/** 更新求职 CRM 信息请求（Java 的 `JobCrmUpdateDTO`） */
export interface JobCrmUpdateDTO {
  applicationStage?: JobApplicationStage
  /** 传空字符串 = 解除绑定；不传 = 不动 */
  linkedResumeId?: string | null
  salaryOffer?: string | null
  /** 有值时直接覆盖；要清空请用 clearNextActionAt（传 null 只是「不修改」） */
  nextActionAt?: string | null
  /** 显式清空待办提醒（nextActionAt 有值时以 nextActionAt 为准） */
  clearNextActionAt?: boolean
  crmNotes?: string | null
}
