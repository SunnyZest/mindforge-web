/**
 * 后端接口的类型定义 —— 照着 Java 侧的 VO 抄过来的。
 *
 * ⚠️ 后端【没有】配置 Jackson 的 NON_NULL，所以 null 字段会照样出现在 JSON 里
 * （实测响应里有 `"createdAt":null`）。所以这里用 `string | null` 而不是可选属性 `?` ——
 * 两者含义不同：`?` 是「字段可能不存在」，`| null` 是「字段在，但值是 null」。
 * 写错了前端会出现 `undefined` 和 `null` 两套判断，很烦。
 *
 * 按业务域拆在 `types/` 下（common / auth / user / ...），本文件只做统一出口，
 * 原有 `from '@mindforge/shared'` 的导入路径不变。
 */

// ---------- 通用信封与分页 ----------
export type { Result, PageResult, PageQuery } from './common'

// ---------- 认证、注册与本机用户资料 ----------
export type { UserInfoVO, LoginVO, TokenVO, LoginDTO, RegisterDTO, VerificationChannel, VerificationScene, SendVerificationCodeDTO, ResetPasswordDTO, ChangePasswordDTO, UserProfileVO, UserProfileUpdateDTO } from './auth'

// ---------- 管理端：用户、角色与权限 ----------
export type { UserSummaryVO, UserListQuery, AdminUserRoleVO, AdminUserDetailVO, AdminUserCreateDTO, UserUpdateDTO, UserStatusDTO, AssignRolesDTO, RoleVO, PermissionVO, RoleCreateDTO, RoleUpdateDTO, AssignPermissionsDTO } from './user'

// ---------- 管理端：知识库 / 文档 / 分块 ----------
export type { AdminKnowledgeBaseVO, AdminKnowledgeBaseQuery, ParseStatus, ChunkStatus, VectorStatus, AdminDocumentVO, AdminDocumentQuery, DocumentStatusUpdateDTO, ChunkVO } from './admin-knowledge'

// ---------- 管理端：AI 模型、成本防护、审计与仪表盘 ----------
export type { AiScene, AiModelVO, AiModelCreateDTO, AiModelUpdateDTO, AiEffectiveSceneVO, AiEffectiveConfigVO, AiGuardStatusVO, AiGuardToggleDTO, AuditLogVO, AuditLogQuery, DashboardVO } from './ai-config'

// ---------- 用户端：简历 ----------
export type { ResumeParseStatus, SkillType, ProficiencyLevel, OptimizeTarget, ResumeVO, ResumeSkill, ResumeEducation, ResumeWorkExperience, ResumeProject, StructuredResume, ResumeDetailVO, ResumeParsedVO, ResumeOptimizeDTO, ResumeOptimizeItem, ResumeOptimizeVO, ResumeQuery, ResumeUpdateDTO } from './resume'

// ---------- 用户端：目标职位与看板 ----------
export type { JobSkill, StructuredJob, JobApplicationStage, JobVO, JobDetailVO, JobCreateDTO, JobUpdateDTO, JobQuery, JobKanbanCardVO, JobKanbanColumnVO, JobKanbanStatsVO, JobStageUpdateDTO, JobCrmUpdateDTO } from './job'

// ---------- 用户端：模拟面试、报告与错题本 ----------
export type { InterviewType, InterviewDifficulty, InterviewStatus, QuestionType, InterviewAnalysis, InterviewQuestionVO, InterviewVO, InterviewDetailVO, InterviewCreateDTO, InterviewAnswerDTO, InterviewAnswerResultVO, InterviewReportVO, InterviewQuery, MistakeMasteryStatus, InterviewMistakeStatsVO, GrowthTrendPointVO, GrowthTrendVO, InterviewMistakeVO, InterviewMistakeQuery, InterviewPracticeDTO } from './interview'

// ---------- 用户端：知识库与文档 ----------
export type { KnowledgeBaseVO, KnowledgeBaseCreateDTO, KnowledgeBaseUpdateDTO, ImportUrlDTO, KnowledgeBaseStatsVO, DocumentVO, DocumentStatusVO } from './knowledge'

// ---------- 用户端：对话问答（RAG / SSE） ----------
export type { SourceVO, ConversationVO, MessageVO, ConversationDetailVO, CreateConversationDTO, SendMessageDTO, SendMessageResultVO, RagSearchDTO, SearchHitVO, RagSearchResultVO, RagFeedbackDTO, ChatStreamSourcesEvent, ChatStreamToolCallEvent, ChatStreamToolResultEvent, ChatToolTraceItem, ChatStreamDeltaEvent, ChatStreamDoneEvent, ChatStreamErrorEvent } from './chat'

// ---------- 管理端：Prompt 管理与 AI 用量 ----------
export type { PromptStatus, PromptVO, PromptGroupVO, PromptOptionVO, PromptCreateDTO, PromptUpdateDTO, UsageSummaryVO, UsageDailyVO, UsageByModelVO, UsageQuery } from './prompt'

// ---------- 管理端：性能耗时与高危操作告警 ----------
export type { PerfMetricType, PerfMetricsQuery, PerfTypeSummaryVO, PerfBreakdownVO, PerfTrendVO, AdminAlertVO, AdminAlertQuery } from './perf'

// ---------- 用户端：简历-JD 匹配分析与 ATS 跑分 ----------
export type { AnalysisCategory, AnalysisVerdict, ResumeJobAnalysisItemVO, ResumeJobAnalysisVO, ResumeJobAnalysisDTO, ResumeJobAnalysisQuery, AtsKeywordVO, AtsScoreVO } from './match'

// ---------- 用户端：Offer 对比 ----------
export type { OfferStatus, OfferDimension, OfferVO, OfferScoreInput, OfferCreateDTO, OfferUpdateDTO, OfferStatusDTO, OfferCompareDTO, OfferCompareItemVO, OfferCompareVO, OfferQuery } from './offer'

// ---------- 用户端：面试日程与邀约抽取 ----------
export type { JobEventType, JobEventMode, JobEventStatus, JobEventVO, JobEventSaveDTO, ExtractedEventField, ExtractedJobEventVO, InvitationExtractVO, InvitationExtractDTO } from './calendar'
export { JOB_EVENT_TYPE_LABELS, JOB_EVENT_MODE_LABELS, INVITATION_FILE_TYPES } from './calendar'

// ---------- AI 服务状态与高危操作二次确认 ----------
export type { AiEngineStatus, AiStatusVO, AiQuotaVO, ConfirmTokenVO } from './ai-status'

// ---------- 用户端：薪酬估算 ----------
export type { SalaryEstimateDTO, SalaryConfidence, SalaryEstimateVO } from './salary'

// ---------- 用户端：回收站 ----------
export type { RecycleResourceType, RecycleBinVO, RecycleRestoreResultVO } from './recycle'

// ---------- 管理端：Agent 工具箱 / MCP / Skills ----------
export type { AgentToolType, AgentToolHttpMethod, AgentToolVO, AgentToolCreateDTO, AgentToolUpdateDTO, AgentToolTestDTO, AgentToolTestResultVO, McpDiscoverDTO, McpDiscoveredToolVO, McpDiscoverResultVO, McpImportToolItemDTO, McpImportDTO, AgentSkillVO, AgentSkillCreateDTO, AgentSkillUpdateDTO, AgentRuntimeStatusVO } from './agent'

// ---------- 登录会话与设备管理 ----------
export type { SessionVO } from './session'

// ---------- 用户端：后台 AI 慢任务 ----------
export type { UserAiTaskVO, UserAiTaskCreateDTO, UserAiTaskUpdateDTO } from './ai-task'

// ---------- 首页天气关怀 ----------
export type { WeatherCareVO, CareLineVO, CareMetricVO } from './weather'
