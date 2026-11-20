# MindForge Web（心铸智聘 前端）

<p align="center">
  <strong>现代数字化全链路智能求职协同与运营管理工作台</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Vue-3.5-4FC08D?style=flat-square&logo=vuedotjs" alt="Vue 3.5" />
  <img src="https://img.shields.io/badge/TypeScript-5.6-3178C6?style=flat-square&logo=typescript" alt="TypeScript 5.6" />
  <img src="https://img.shields.io/badge/Vite-5.4-646CFF?style=flat-square&logo=vite" alt="Vite 5.4" />
  <img src="https://img.shields.io/badge/Element%20Plus-2.14-409EFF?style=flat-square&logo=elementplus" alt="Element Plus 2.14" />
  <img src="https://img.shields.io/badge/Pinia-2.3-yellow?style=flat-square" alt="Pinia 2.3" />
  <img src="https://img.shields.io/badge/pnpm-workspace-F69220?style=flat-square&logo=pnpm" alt="pnpm workspace" />
  <img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="License" />
</p>

---

## 项目背景与宗旨

现代数字化招聘与求职交互中，求职者与运营人员面临着显著的体验痛点与工具断层：

- **交互体验碎片化**：求职全生命周期（简历、投递、面试、Offer、复盘）割裂于不同工具，各环节数据无法实现上下文联动，用户需要反复进行人工复制与格式转换。
- **AI 交互可信度存疑**：传统对话型 AI 缺乏结构化约束与依据溯源，求职者难以直观确认 AI 给出的优化建议或抽取内容是否真实可靠、是否存在模型幻觉。
- **长耗时任务体验中断**：深度人岗匹配、长篇简历优化与面试综合报告生成通常属于 60s~180s 的重算力任务，传统同步等待极易导致用户离开页面后进度丢失、状态脱节。
- **双端体系协同成本高**：求职者端与运营管理端如果割裂维护，极易出现接口契约漂移、鉴权逻辑脱节、设计规范不一致等工程痛点。

**MindForge Web** 采用现代化 **Monorepo（单仓多包）架构**，在一套工程底座中深度驱动「求职者端应用（`apps/user`）」与「运营管理端应用（`apps/admin`）」，共享底层契约类型、统一请求内核与设计系统。平台致力于提供全链路可观测、高保真溯源、长任务防中断的卓越人机交互体验。

---

## 核心功能与工作台体验

![工作台首页](docs/screenshots/workspace.webp)

### 1. 求职者工作台（`apps/user`）

#### 智能简历全景工作台
- **双栏高亮定位校验**：多格式文件（PDF/DOCX/图片）结构化解析后，支持原文与抽取结果左右分栏对照联动，点击结构化字段即可在原文对应片段高亮溯源，杜绝无事实依据的生成。
- **ATS 关键词评测与精修**：针对目标岗位 JD 提供多维匹配诊断，给出结构化表达优化建议，支持在线高质量编辑与服务端标准化导出。

![简历结构化对照](docs/screenshots/resume-structured.webp)

#### 机会看板与智能日程流转
- **敏捷投递看板**：按阶段（投递中、面试中、已获得 Offer、已归档）直观跟踪求职进度，每张卡片深度绑定匹配指数、简历版本与跟进备注。
- **邀约智能结构化抽取**：支持从沟通记录、邮件或截图一键提取面试时间、地点、形式与轮次，自动写入日历并配置到期提醒。

![投递看板](docs/screenshots/kanban.webp)

#### 全真场景模拟面试与闭环复盘
- **上下文智能追问**：基于候选人履历与岗位核心要求动态出题，支持多轮深度专业追问与回答反问。
- **能力雷达图与错题靶向练习**：涵盖技术深度、工程规范、问题解决、沟通表达与岗位契合五大维度评估，自动生成复盘报告；薄弱点自动归入错题本，支持单题重练。

![面试复盘报告](docs/screenshots/interview-report.webp)

#### 全局后台慢任务中心（`useAiTaskStore`）
- **秒表计时与防刷新中断**：针对 60s~180s 的复杂 AI 长任务，支持无缝切页、最小化、断网重连与页面刷新自动续接。
- **跨端任务持久化**：与后端慢任务中心紧密协同，支持离线任务状态同步，确保用户在任何终端均能检索历史已完成任务结果。

#### AI 思考流与智能体工具轨迹（`AiThinkingStream` & `AgentToolTraceCard`）
- **真流式（True Streaming）秒开推流**：智能体最终回复支持毫秒级逐字打字机推流（TTFT < 0.5s），消除传统长文本生成时的空白等待。
- **工具调用轨迹全景折叠卡片**：结构化展示智能体在多轮推演中调用的工具链（包含执行状态、展示名称、入参摘要、出参摘要及耗时毫秒），保障 AI 决策链路完全可信可解释。

---

### 2. 运营与管理中枢（`apps/admin`）

- **全站指标监控大盘**：直观展示全站用户增长、业务流转状态与大模型 Token 消耗走势。
- **双端统一 RBAC 矩阵**：基于共享权限码体系，集中化管理用户角色与接口/菜单细粒度权限配置。
- **官方公域智库治理**：支持多源文档批量上传、网页清洗提取、切片分块可视化预览与状态异常重试。
- **动态 AI 模型路由中枢**：支持对话、向量化、重排模型的独立参数解耦与热更新生效，支持实时查看生效配置来源。
- **全链路操作审计与预警**：记录关键业务操作日志与敏感行为，提供高危动作即时拦截与安全追溯。

---

## 前端技术架构与工程设计

### 1. 单仓多包（Monorepo）拓扑
```text
mindforge/
├── apps/
│   ├── user/                 # 求职者端 Web 应用（默认端口 :5173，基准路由 /）
│   └── admin/                # 运营管理端 Web 应用（默认端口 :5174，基准路由 /admin/）
├── packages/
│   └── shared/               # 双端共享内核（类型契约、HTTP 客户端、RBAC 权限码、主题 Token）
├── docs/                     # 架构文档与高清交互插图
├── package.json              # 顶层 Monorepo 依赖与脚本编排
└── pnpm-workspace.yaml       # 工作空间包范围定义
```

### 2. 统一通信与契约规范
- **单飞 Token 轮换刷新（Single-flight Refresh）**：内置请求拦截器自动附加身份凭证，遇到 401 触发单飞刷新机制，杜绝并发请求重复刷新导致的凭证失效。
- **雪花 ID 精度保护**：所有业务模型主键严格以字符串类型（`string`）处理，规避 JavaScript 64 位大整数精度静默截断风险。
- **隔离命名空间存储**：双端本地持久化键名分别采用 `mf_user_` 与 `mf_admin_` 前缀，确保同域环境下互不干扰。
- **SSE 流式传输与缓冲控制**：深度适配 EventSource / SSE 协议，配合网关层关闭缓冲，保障打字机效果流畅输出。

---

## 技术栈概览

| 类别 | 选用技术 | 版本 | 核心价值 |
| :--- | :--- | :--- | :--- |
| **基础框架** | Vue 3（Composition API） | 3.5.x | 现代响应式内核，具备优异的渲染性能与组合逻辑复用能力 |
| **开发语言** | TypeScript | 5.6.x | 静态类型安全推导，双端共享强类型契约模型 |
| **构建系统** | Vite | 5.4.x | 秒级冷启动与极速模块热更新（HMR） |
| **状态管理** | Pinia | 2.3.x | 模块化响应式状态容器，支持慢任务与用户凭证全局管理 |
| **路由驱动** | Vue Router | 4.6.x | HTML5 History 模式，配合动态路由表实现精细化权限拦截 |
| **组件界面** | Element Plus | 2.14.x | 现代化企业级 UI 组件库，全量采用按需加载与定制化主题 |
| **数据可视化** | ECharts | 6.1.x | 核心模块化引入，降低包体积并实现高保真能力雷达图与趋势图 |

---

## 快速上手与工程脚本

### 前置环境
- Node.js >= 20.0.0
- pnpm >= 10.0.0

### 安装与启动
```bash
# 启用 pnpm 并安装全量工作空间依赖
corepack enable pnpm
pnpm install

# 启动双端开发服务器
pnpm dev         # 同时拉起用户端 (:5173) 与管理端 (:5174)
pnpm dev:user    # 仅启动求职者工作台
pnpm dev:admin   # 仅启动运营管理端
```

### 代码检查与生产构建
```bash
# 全局静态类型检查 (TypeScript + vue-tsc)
pnpm typecheck

# 规范语法与格式检查
pnpm lint

# 生产环境产物编译打包
pnpm build:user  # 生成求职者端静态产物至 apps/user/dist
pnpm build:admin # 生成管理端静态产物至 apps/admin/dist
```

---

## 官方说明与文档规范

> [!IMPORTANT]
> **关于系统接口契约、系统错误码对照表与内部生产部署手册的特别说明：**
> 本系统的详细接口契约定义、全量错误码字典以及深度生产部署手册均由研发团队在本地专属规范库中统一维护，不随本公开代码仓库分发。如需了解接入细节或开展定制集成，请联系项目维护团队或提交 Issue 咨询。

---

## 开源许可证

本项目基于 [MIT License](LICENSE) 许可证发布。
