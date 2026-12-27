/**
 * `@mindforge/shared` 的统一出口。
 *
 * ⚠️ 这里用显式的 `export type` / `export` 而不是 `export *`：
 * 项目开了 `verbatimModuleSyntax`，类型必须用 `export type` 才能保证
 * 编译后不会留下一条指向不存在东西的 import。
 */

// ---------- 类型（后端 VO / DTO 的对应物）----------
export type {
  Result,
  PageResult,
  PageQuery,
  LoginDTO,
  LoginVO,
  TokenVO,
  UserInfoVO,
  UserSummaryVO,
  UserListQuery,
  // 管理端：用户详情（比列表多角色明细 / 登录安全 / 资源占用）
  AdminUserRoleVO,
  AdminUserDetailVO,
  // 用户端：注册 / 改密 / 个人资料
  RegisterDTO,
  ChangePasswordDTO,
  // 用户端：邮箱验证码（注册 / 忘记密码）
  VerificationChannel,
  VerificationScene,
  SendVerificationCodeDTO,
  ResetPasswordDTO,
  UserProfileVO,
  UserProfileUpdateDTO,
  // 用户管理（写操作）
  AdminUserCreateDTO,
  UserUpdateDTO,
  UserStatusDTO,
  AssignRolesDTO,
  // 角色与权限
  RoleVO,
  PermissionVO,
  RoleCreateDTO,
  RoleUpdateDTO,
  AssignPermissionsDTO,
  // 知识库 / 文档 / 分块
  AdminKnowledgeBaseVO,
  AdminKnowledgeBaseQuery,
  AdminDocumentVO,
  AdminDocumentQuery,
  DocumentStatusUpdateDTO,
  ChunkVO,
  ParseStatus,
  ChunkStatus,
  VectorStatus,
  // AI 模型
  AiModelVO,
  AiModelCreateDTO,
  AiModelUpdateDTO,
  AiEffectiveConfigVO,
  AiEffectiveSceneVO,
  AiScene,
  // AI 成本防护
  AiGuardStatusVO,
  AiGuardToggleDTO,
  // 审计日志 / 仪表盘
  AuditLogVO,
  AuditLogQuery,
  DashboardVO,
  // 用户端：简历
  ResumeParseStatus,
  SkillType,
  ProficiencyLevel,
  OptimizeTarget,
  ResumeVO,
  ResumeQuery,
  ResumeDetailVO,
  ResumeParsedVO,
  StructuredResume,
  ResumeSkill,
  ResumeEducation,
  ResumeWorkExperience,
  ResumeProject,
  ResumeOptimizeDTO,
  ResumeOptimizeVO,
  ResumeOptimizeItem,
  ResumeUpdateDTO,
  // 用户端：职位 JD
  JobVO,
  JobQuery,
  JobDetailVO,
  JobCreateDTO,
  JobUpdateDTO,
  StructuredJob,
  JobSkill,
  JobApplicationStage,
  JobKanbanCardVO,
  JobKanbanColumnVO,
  JobKanbanStatsVO,
  JobStageUpdateDTO,
  JobCrmUpdateDTO,
  // 用户端：模拟面试
  InterviewType,
  InterviewDifficulty,
  InterviewStatus,
  QuestionType,
  InterviewVO,
  InterviewQuery,
  InterviewDetailVO,
  InterviewQuestionVO,
  InterviewAnalysis,
  InterviewCreateDTO,
  InterviewAnswerDTO,
  InterviewAnswerResultVO,
  InterviewReportVO,
  MistakeMasteryStatus,
  InterviewMistakeStatsVO,
  InterviewMistakeVO,
  InterviewMistakeQuery,
  InterviewPracticeDTO,
  // 用户端：能力成长曲线
  GrowthTrendPointVO,
  GrowthTrendVO,
  // 用户端：知识库 / 文档 / 分块
  KnowledgeBaseVO,
  KnowledgeBaseCreateDTO,
  KnowledgeBaseUpdateDTO,
  KnowledgeBaseStatsVO,
  ImportUrlDTO,
  DocumentVO,
  DocumentStatusVO,
  // ChunkVO 上面已经导出过（管理端在用），这里不重复 —— 同一个类型别导出两次
  // 用户端：对话问答（RAG）
  SourceVO,
  ConversationVO,
  ConversationDetailVO,
  MessageVO,
  CreateConversationDTO,
  SendMessageDTO,
  SendMessageResultVO,
  RagSearchDTO,
  RagSearchResultVO,
  SearchHitVO,
  RagFeedbackDTO,
  ChatStreamSourcesEvent,
  ChatStreamToolCallEvent,
  ChatStreamToolResultEvent,
  ChatToolTraceItem,
  ChatStreamDeltaEvent,
  ChatStreamDoneEvent,
  ChatStreamErrorEvent,
  // 管理端：Prompt 管理 / AI 用量
  PromptStatus,
  PromptVO,
  PromptGroupVO,
  PromptCreateDTO,
  PromptUpdateDTO,
  PromptOptionVO,
  UsageSummaryVO,
  UsageDailyVO,
  UsageByModelVO,
  UsageQuery,
  // 管理端：性能耗时
  PerfMetricType,
  PerfMetricsQuery,
  PerfTypeSummaryVO,
  PerfBreakdownVO,
  PerfTrendVO,
  // 管理端：高危操作告警
  AdminAlertVO,
  AdminAlertQuery,
  // 用户端：简历-JD 匹配分析
  AnalysisCategory,
  AnalysisVerdict,
  ResumeJobAnalysisItemVO,
  ResumeJobAnalysisVO,
  ResumeJobAnalysisDTO,
  ResumeJobAnalysisQuery,
  // ATS 关键词跑分
  AtsKeywordVO,
  AtsScoreVO,
  // Offer 对比（五维打分表）
  OfferStatus,
  OfferDimension,
  OfferVO,
  OfferScoreInput,
  OfferCreateDTO,
  OfferUpdateDTO,
  OfferStatusDTO,
  OfferCompareDTO,
  OfferCompareItemVO,
  OfferCompareVO,
  OfferQuery,
  JobEventVO,
  JobEventSaveDTO,
  JobEventType,
  JobEventMode,
  JobEventStatus,
  // 用户端：面试邀约抽取
  ExtractedJobEventVO,
  ExtractedEventField,
  InvitationExtractVO,
  InvitationExtractDTO,
  ConfirmTokenVO,
  AiEngineStatus,
  AiStatusVO,
  AiQuotaVO,
  // 用户端：薪酬估算
  SalaryEstimateDTO,
  SalaryEstimateVO,
  SalaryConfidence,
  RecycleBinVO,
  RecycleResourceType,
  RecycleRestoreResultVO,
  // 管理端：Agent 工具箱 / MCP 导入 / Skills
  AgentToolType,
  AgentToolHttpMethod,
  AgentToolVO,
  AgentToolCreateDTO,
  AgentToolUpdateDTO,
  AgentToolTestDTO,
  AgentToolTestResultVO,
  McpDiscoverDTO,
  McpDiscoveredToolVO,
  McpDiscoverResultVO,
  McpImportToolItemDTO,
  McpImportDTO,
  AgentSkillVO,
  AgentSkillCreateDTO,
  AgentSkillUpdateDTO,
  AgentRuntimeStatusVO,
  // 登录会话与设备管理
  SessionVO,
  // 用户全局后台 AI 慢任务
  UserAiTaskVO,
  UserAiTaskCreateDTO,
  UserAiTaskUpdateDTO,
  // 首页天气关怀卡片
  WeatherCareVO,
  CareLineVO,
  CareMetricVO,
} from './types'

// ⚠️ 这两个是【运行时值】（const 映射表，模板里直接要用），不能放进上面的 export type 块
//    —— export type 会被整体擦除，运行时根本拿不到，模板渲染会报 undefined。
export { JOB_EVENT_TYPE_LABELS, JOB_EVENT_MODE_LABELS, INVITATION_FILE_TYPES } from './types'

// ---------- HTTP 客户端 ----------
export { createHttp, BizError, HttpError } from './http'
export type { HttpClient, HttpClientOptions } from './http'

// ---------- token 存储 ----------
export { createTokenStore } from './auth'
export type { TokenStore } from './auth'

// ---------- 权限 ----------
export { hasPermission, hasAnyPermission, hasAllPermissions } from './permission'
export type { Permission, AdminPermission, AppPermission } from './permission'

// ---------- 主题（两端共用，不依赖框架）----------
export { THEME_ATTR, normalizeTheme, readStoredTheme, applyTheme, persistTheme } from './theme'
export type { ThemeMode } from './theme'

// ---------- 展示用的格式化（纯函数，两端共用）----------
export { formatDateTime, formatCount, formatBytes } from './format'

// ---------- 路由加载进度条（两端共用）----------
export { startProgress, doneProgress } from './progress'

// ---------- 动态环境背景与鼠标微交互 ----------
export { setupAmbientBackground } from './ambient'

// ---------- ECharts 液态玻璃主题辅助 ----------
export {
  APPLE_PALETTE,
  getChartTokens,
  getGlassTooltipOption,
  getPieTooltipOption,
  getCommonGrid,
  withAlpha,
} from './echarts-theme'
export type { ChartTokens } from './echarts-theme'

// ---------- 异步路由分包重试辅助 ----------
export { lazyView } from './router-util'
