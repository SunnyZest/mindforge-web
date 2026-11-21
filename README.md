# MindForge Web（心铸智聘 前端）

<p align="center">
  <strong>基于 Vue 3.5 + TypeScript 5.6 + Vite 5.4 + Element Plus 的现代数字化全链路智能求职协同与运营管理工作台</strong>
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

## 目录

- [项目介绍](#项目介绍)
- [双端架构模式](#双端架构模式)
- [核心业务功能与界面效果](#核心业务功能与界面效果)
- [技术选型](#技术选型)
- [项目结构](#项目结构)
- [快速开始与本地开发](#快速开始与本地开发)
- [工程规范与设计模式](#工程规范与设计模式)
- [官方说明与文档规范](#官方说明与文档规范)
- [许可证](#许可证)

---

## 项目介绍

**MindForge Web** 是 MindForge AI（心铸智聘）系统的前端工程总仓库，采用现代化的 **Monorepo（单仓多包）** 架构设计，同时驱动面向求职者的数字化求职工作台（`apps/user`）与面向运营运维人员的管理监控后台（`apps/admin`）。

### 为什么做这个项目？
现代求职流程天然具有长周期、多环节与多端碎片化的特性：
- **流程割裂与反复录入**：求职者在准备简历、挑选岗位、跟踪投递、演练面试与对比 Offer 的全生命周期中，信息割裂在多个软件，缺乏上下文贯通的统一工作台。
- **AI 交互可信度与黑盒焦虑**：普通对话界面缺乏结构化对照与依据溯源能力，用户无法快速验证模型抽取或建议是否真实可靠。
- **长耗时慢任务易丢失断连**：简历深度改写与全流程面试报告生成等重算力慢任务耗时 60s~180s，传统界面极易因页面切换或网络刷新丢失交互态。
- **双端割裂导致契约漂移**：求职端与管理端若分开独立维护，极易在接口类型、鉴权逻辑、错误码解析和设计规范上产生漂移。

MindForge Web 通过共享底层契约类型、统一请求内核与设计系统，提供全链路高保真溯源、慢任务切页秒级恢复、以及秒开流式推流的高品质交互体验。

---

## 双端架构模式

仓库通过 pnpm workspace 管理两个独立 Web 应用与一个公共核心包：

| 子包目录 | 面向用户 | 默认端口 | 路由基准 | 核心职责 |
| :--- | :--- | :--- | :--- | :--- |
| **`apps/user`** | 个人求职者 | `5173` | `/` | 智能简历工作台、人岗匹配看板、模拟面试与雷达复盘、慢任务中心 |
| **`apps/admin`** | 平台运营与运维 | `5174` | `/admin/` | 全站数据监控大盘、统一 RBAC 角色权限矩阵、公域智库治理、模型动态路由 |
| **`packages/shared`** | 双端公共内核 | — | — | 强类型契约、统一 HTTP 客户端、单飞 Token 轮换、设计 Token 与组件覆盖样式 |

---

## 核心业务功能与界面效果

### 1. 工作台总览与综合实力态势
展示备战综合实力态势、模拟面试均分、已掌握考点与薄弱错题；内置全局悬浮慢任务中心，支持 60s~180s AI 异步任务的后台秒表计时与状态同步。

![工作台总览](docs/screenshots/workspace.webp)

### 2. 简历智能抽取与双栏原文对照
支持多种文件格式结构化抽取，右侧结构化字段与左侧原文段落双向高亮锚定；支持目标岗位针对性改写建议、ATS 匹配打分与服务端高保真无损导出。

![简历结构化对照](docs/screenshots/resume-structured.webp)

### 3. 目标职位与敏捷投递看板
看板多阶段追踪求职进展；卡片聚合匹配指数、关联简历与跟进备注；支持从聊天记录或邮件一键结构化抽取面试邀约并写入日历。

![投递看板](docs/screenshots/kanban.webp)

### 4. 全真模拟面试与五维复盘雷达
基于候选人真实履历细节与目标 JD 动态出题；面试结束后生成包含“技术深度、沟通表达、问题解决、工程规范、岗位契合”五维雷达诊断与错题靶向练习。

![面试复盘报告](docs/screenshots/interview-report.webp)

---

## 技术选型

| 类别 | 选用技术 | 版本 | 说明 |
| :--- | :--- | :--- | :--- |
| **核心框架** | Vue.js | 3.5.x | 组合式 API（Composition API），极速响应式更新 |
| **开发语言** | TypeScript | 5.6.x | 双端共享强类型契约，编译期类型安全 |
| **构建引擎** | Vite | 5.4.x | 秒级冷启动与高性能开发热重载（HMR） |
| **状态管理** | Pinia | 2.3.x | 模块化全局状态流，接管长慢任务与会话生命周期 |
| **路由驱动** | Vue Router | 4.6.x | HTML5 History 模式，支持路由细粒度权限码校验 |
| **UI 组件库** | Element Plus | 2.14.x | 企业级设计系统，全量采用按需自动导入与样式定制 |
| **图表可视化** | ECharts | 6.1.x | 核心模块化按需引入，包体积优化逾 60% |
| **包管理工具** | pnpm | 10.0+ | 高效安全的 Workspace 依赖隔离与软链接共享 |

---

## 项目结构

```text
mindforge-web/
├── apps/
│   ├── user/                 # 求职者端应用源码
│   │   └── src/
│   │       ├── api/          # 接口层（对齐后端 Controller 契约）
│   │       ├── components/   # 智能体工具卡片、思考流等业务组件
│   │       ├── stores/       # Pinia 状态（auth、useAiTaskStore）
│   │       ├── views/        # 页面视图（工作台、简历、职位、面试）
│   │       └── router/       # 路由与权限守卫定义
│   └── admin/                # 运营管理端应用源码
│       └── src/              # 结构与 user 一致，专注 RBAC 与运维监控
├── packages/
│   └── shared/               # 双端共享公共库（无构建开销，源码直引）
│       ├── src/              # 类型定义、HTTP 通信拦截器、权限码常量
│       └── styles/           # 现代化设计 Token 与主题变量
├── docs/                     # 架构文档与交互高清插图
├── package.json              # Monorepo 根依赖声明
└── pnpm-workspace.yaml       # 工作空间配置
```

---

## 快速开始与本地开发

### 1. 环境准备
- **Node.js**: >= 20.0.0
- **pnpm**: >= 10.0.0（推荐通过 `corepack` 开启）

### 2. 依赖安装与启动
```bash
# 1. 启用 pnpm 并安装工作空间全量依赖
corepack enable pnpm
pnpm install

# 2. 启动开发服务器（支持同时拉起或独立拉起）
pnpm dev         # 同时启动用户端 (:5173) 与管理端 (:5174)
pnpm dev:user    # 仅启动求职者工作台 (http://localhost:5173/)
pnpm dev:admin   # 仅启动运营管理端 (http://localhost:5174/admin/)
```

### 3. API 代理与跨域
本地开发模式下，Vite 已在配置文件中将 `/api` 前缀自动反向代理至后端 `http://localhost:8080/api`，开发者无需在浏览器端处理任何跨域问题。

### 4. 代码质量检查与生产构建
```bash
# 静态类型检查 (TypeScript + vue-tsc)
pnpm typecheck

# 语法规范与样式检查
pnpm lint

# 生产环境编译打包
pnpm build:user  # 输出至 apps/user/dist
pnpm build:admin # 输出至 apps/admin/dist
```

---

## 工程规范与设计模式

1. **单飞 Token 轮换刷新（Single-flight Refresh）**：遭遇 401 认证异常时，请求拦截器自动拦截并以单飞模式向服务端请求换票，排队重放等待队列，杜绝高频并发刷新导致账号被误踢。
2. **大整数雪花 ID 安全解析**：所有实体 ID 契约均强制声明为 `string` 类型，规避 JavaScript 原生 64 位整型精度截断问题。
3. **命名空间本地存储隔离**：用户端与管理端持久化存储分别采用 `mf_user_` 与 `mf_admin_` 前缀，同域部署场景下杜绝会话串号。
4. **SSE 流式无缓冲代理**：流式对话与打字机推流需确保反向代理层关闭响应缓冲（`proxy_buffering off`），保障毫秒级首字推流体验。

---

## 接口文档与错误码规范

前端工程基于统一契约严格对接后端与 AI 服务：
- **Java 后端接口文档（Knife4j）**：`http://localhost:8080/doc.html`
- **AI 引擎交互式文档（FastAPI Swagger）**：`http://localhost:8000/docs`
- **统一响应契约**：统一采用 `Result<T>` 信封（`code === 0` 判定为成功，全局拦截器自动转换统一错误提示与 401 换票流程）。
- **统一错误码支持**：业务异常统一在 `@packages/shared` 与 Axios 拦截器中依据 400xx / 401xx / 403xx / 429xx / 500xx 实现精细化 Toast / Modal 友好交互。

---

## 许可证

本项目基于 [MIT License](LICENSE) 许可证发布。
