/**
 * 用户端：简历-JD 匹配分析与 ATS 跑分。
 *
 * 从原 `types.ts` 按业务域拆出；对外仍由 `types/index.ts` 统一导出，
 * 使用方继续 `import type { ... } from '@mindforge/shared'`。
 */

// ---------- 用户端：简历-JD 匹配分析 ----------
export type AnalysisCategory = 'SKILL' | 'EXPERIENCE' | 'EDUCATION' | 'OTHER'

export type AnalysisVerdict =
  'MATCHED' | 'EXPRESSION_GAP' | 'INSUFFICIENT_EVIDENCE' | 'REAL_GAP' | 'UNCERTAIN'

export interface ResumeJobAnalysisItemVO {
  category: AnalysisCategory
  requirement: string
  verdict: AnalysisVerdict
  /** 简历原文中的凭据。verdict = MATCHED 时一定非空；判断不出依据时为 null */
  evidence: string | null
  /** 具体可执行的修改建议 */
  advice: string
}

export interface ResumeJobAnalysisVO {
  analysisId: string
  resumeId: string
  jobId: string
  /** 仅展示参考，别拿它当主要结论 */
  overallScore: number
  summary: string
  items: ResumeJobAnalysisItemVO[]
  matchedSkills: string[]
  missingSkills: string[]
  matchedExperience: string[]
  missingExperience: string[]
  suggestions: string[]
  createdAt: string
}

export interface ResumeJobAnalysisDTO {
  resumeId: string
  jobId: string
}

export interface ResumeJobAnalysisQuery {
  resumeId: string
  jobId: string
}

// ---------- 用户端：ATS 关键词跑分 ----------

/**
 * ATS 跑分里的一个关键词。
 *
 * ⚠️ 和「简历-JD 匹配分析」是两回事：这个只算「JD 里的关键词在简历里出现了没有」，
 * 纯本地计算、毫秒级、不烧 token、同一输入永远同一分。
 */
export interface AtsKeywordVO {
  keyword: string
  /** 技能类型，如 LANGUAGE / FRAMEWORK / TOOL，可空 */
  skillType: string | null
  /** 是否 JD 明确要求的必须项（必须项在算分时权重翻倍） */
  required: boolean
  /** 简历里是否命中 */
  hit: boolean
  /** 命中来源：SKILL = 简历技能表里有；TEXT = 只在正文里出现；null = 未命中 */
  hitSource: 'SKILL' | 'TEXT' | null
  /** 简历里标注的熟练度（结构化命中时才有） */
  proficiency: string | null
  /** 在简历原文里出现的次数 */
  occurrences: number
}

export interface AtsScoreVO {
  resumeId: string
  jobId: string
  /** 加权覆盖率得分 0-100（必须项 2 倍权重） */
  score: number
  /** 档位：≥80 HIGH / ≥60 MEDIUM / 其他 LOW，前端用它决定配色 */
  level: 'HIGH' | 'MEDIUM' | 'LOW'
  totalKeywords: number
  matchedKeywords: number
  requiredTotal: number
  requiredMatched: number
  /** 一句话结论，可直接展示 */
  summary: string
  /** 全部关键词及命中情况（渲染成标签墙） */
  keywords: AtsKeywordVO[]
  /** 缺失的必须项 —— 最该先处理的 */
  missingRequired: AtsKeywordVO[]
  advice: string[]
  /** 固定免责说明：本分数只反映关键词是否出现，不代表能力匹配度。建议原样展示 */
  disclaimer: string
}
