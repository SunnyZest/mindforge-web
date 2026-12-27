/**
 * 用户端：模拟面试、报告与错题本。
 *
 * 从原 `types.ts` 按业务域拆出；对外仍由 `types/index.ts` 统一导出，
 * 使用方继续 `import type { ... } from '@mindforge/shared'`。
 */

import type { PageQuery } from './common'

// ============================================================================
//  用户端 —— 模拟面试
//  对着 Java 的 pojo/vo/Interview*.java、pojo/dto/Interview*.java
//  和 Python 的 app/services/interview.py 核过。
//
//  ★ 流程是【五步】，别把「创建」和「出题」合成一步：
//    创建（快）→ 出题（慢）→ 开始作答（快）→ 逐题提交（慢）→ 结束出报告（慢）
//    后端刻意拆开：创建失败（参数错）和出题失败（AI 超时）是两类问题，
//    合成一个接口前端说不清该提示什么，而且出题失败后没法重试。
// ============================================================================

/** 面试类型（创建时选） */
export type InterviewType = 'TECHNICAL' | 'BEHAVIORAL' | 'MIXED'

/** 难度 */
export type InterviewDifficulty = 'EASY' | 'MEDIUM' | 'HARD'

/** 状态机：CREATED → IN_PROGRESS → FINISHED */
export type InterviewStatus = 'CREATED' | 'IN_PROGRESS' | 'FINISHED'

/** 单题的类型（由 AI 出题时决定，和面试类型不是一回事） */
export type QuestionType = 'TECHNICAL' | 'BEHAVIORAL' | 'SITUATIONAL'

/** 单题的 AI 分析（Java 的 `InterviewAnalysisVO`） */
export interface InterviewAnalysis {
  score: number | null
  technical: {
    score: number | null
    strengths: string[]
    weaknesses: string[]
  } | null
  communication: {
    clarity: number | null
    issues: string[]
  } | null
  /** 你答漏了的点 —— 这是逐题反馈里最有用的部分 */
  missingPoints: string[]
  comment: string | null
  /** 追问（如果 AI 觉得这题还能再挖） */
  followUp: string | null
}

/** 单题（Java 的 `InterviewQuestionVO`） */
export interface InterviewQuestionVO {
  id: string
  /** ⚠️ 后端【重排过】的编号，从 1 开始连续 —— 可以放心按它排序和找下一题 */
  questionNo: number
  questionType: QuestionType | null
  question: string
  difficulty: InterviewDifficulty | null
  answered: boolean
  userAnswer: string | null
  score: number | null
  aiAnalysis: InterviewAnalysis | null
  answeredAt: string | null
  /** 参考答案的要点 —— 作答前别展示（等于给答案） */
  expectedPoints: string[]
}

/** 面试列表行（Java 的 `InterviewVO`） */
export interface InterviewVO {
  id: string
  title: string
  interviewType: InterviewType
  difficulty: InterviewDifficulty
  status: InterviewStatus
  questionCount: number | null
  answeredCount: number | null
  averageScore: number | null
  resumeId: string | null
  jobId: string | null
  startedAt: string | null
  finishedAt: string | null
  createdAt: string | null
}

/** 面试详情（Java 的 `InterviewDetailVO`）—— 比列表多 questions */
export interface InterviewDetailVO {
  id: string
  title: string
  interviewType: InterviewType
  difficulty: InterviewDifficulty
  status: InterviewStatus
  questionCount: number | null
  answeredCount: number | null
  resumeId: string | null
  jobId: string | null
  startedAt: string | null
  finishedAt: string | null
  createdAt: string | null
  questions: InterviewQuestionVO[]
}

/** 创建面试（Java 的 `InterviewCreateDTO`）—— resumeId / jobId 都可空 */
export interface InterviewCreateDTO {
  /** 可空 —— 支持「不基于简历的通用面试」 */
  resumeId?: string
  jobId?: string
  /** 可空，不传按岗位/简历名自动生成；最长 255 */
  title?: string
  /** 默认 TECHNICAL */
  interviewType?: InterviewType
  /** 默认 MEDIUM */
  difficulty?: InterviewDifficulty
  /** 1~20，默认 5 */
  questionCount?: number
}

/** 提交单题回答（Java 的 `InterviewAnswerDTO`） */
export interface InterviewAnswerDTO {
  /** 必填 */
  questionId: string
  answer?: string
}

/** 提交回答后的返回（Java 的 `InterviewAnswerResultVO`）—— 自带下一题，省一次请求 */
export interface InterviewAnswerResultVO {
  questionId: string
  questionNo: number
  score: number | null
  analysis: InterviewAnalysis | null
  /** 下一题；已经是最后一题时为 null */
  nextQuestion: {
    id: string
    questionNo: number
    question: string
    questionType: QuestionType | null
    difficulty: InterviewDifficulty | null
  } | null
  answeredCount: number
  totalCount: number
  /** 全答完了 —— 这时候才该把「结束面试」的按钮亮出来 */
  allAnswered: boolean
}

/** 面试报告（Java 的 `InterviewReportVO`） */
export interface InterviewReportVO {
  id: string
  interviewId: string
  overallScore: number | null
  technicalScore: number | null
  communicationScore: number | null
  problemSolvingScore: number | null
  /**
   * 工程规范得分（0~100）。
   *
   * ⚠️ 可空：后端补这两个字段之前的历史报告没有值。雷达图只画**真实存在**的维度，
   *    缺的就不出现 —— 不要拿别的分数推算一个顶上，那是在编数字。
   */
  engineeringScore?: number | null
  /**
   * 岗位契合得分（0~100）。
   *
   * ⚠️ 可空，同上。也不要拿 `overallScore` 顶替：总分是三个维度的加权，
   *    把它画成「岗位契合」等于凭空多出一个从未被评估过的维度。
   */
  jobFitScore?: number | null
  strengths: string[]
  weaknesses: string[]
  suggestions: string[]
  /** 长文本总评 */
  reportText: string | null
  createdAt: string | null
}

/** 面试列表查询 */
export interface InterviewQuery extends PageQuery {
  status?: InterviewStatus
}

/** 错题本掌握状态过滤 */
export type MistakeMasteryStatus = 'WEAK' | 'MASTERED' | 'ALL'

/** 错题本统计概览（Java 的 `InterviewMistakeStatsVO`） */
export interface InterviewMistakeStatsVO {
  totalAnswered: number
  weakCount: number
  masteredCount: number
  averageScore: number | null
}

/** 成长曲线上的单场得分快照（Java 的 `GrowthTrendVO.GrowthPoint`） */
export interface GrowthTrendPointVO {
  interviewId: string
  title: string
  date: string | null
  overallScore: number | null
  technicalScore: number | null
  communicationScore: number | null
  problemSolvingScore: number | null
  engineeringScore: number | null
  jobFitScore: number | null
}

/** 能力成长曲线（Java 的 `GrowthTrendVO`） */
export interface GrowthTrendVO {
  rangeDays: number
  points: GrowthTrendPointVO[]
  interviewCount: number
  latestScore: number | null
  previousScore: number | null
  /** 正数表示比上一场进步 */
  delta: number | null
  totalAnswered: number
  masteredCount: number
  weakCount: number
  averageScore: number | null
}

/** 错题本单题记录（Java 的 `InterviewMistakeVO`） */
export interface InterviewMistakeVO {
  questionId: string
  interviewId: string
  interviewTitle: string
  interviewType: InterviewType
  questionNo: number
  questionType: QuestionType | null
  difficulty: InterviewDifficulty | null
  question: string
  userAnswer: string | null
  score: number | null
  mastered: boolean
  aiAnalysis: InterviewAnalysis | null
  expectedPoints: string[]
  answeredAt: string | null
}

/** 错题本分页查询 */
export interface InterviewMistakeQuery extends PageQuery {
  masteryStatus?: MistakeMasteryStatus
  questionType?: QuestionType
  difficulty?: InterviewDifficulty
}

/** 错题本单题重练请求（Java 的 `InterviewPracticeDTO`） */
export interface InterviewPracticeDTO {
  answer: string
}
