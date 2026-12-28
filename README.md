# MindForge Web（心铸智聘 前端）

<p align="center">
  <strong>AI 求职工作台 —— 简历精修、职位跟进、模拟面试、错题复盘与知识库，共用同一份资料</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Vue-3.5-4FC08D?style=flat-square&logo=vuedotjs" alt="Vue 3.5" />
  <img src="https://img.shields.io/badge/TypeScript-5.6-3178C6?style=flat-square&logo=typescript" alt="TypeScript 5.6" />
  <img src="https://img.shields.io/badge/Vite-5.4-646CFF?style=flat-square&logo=vite" alt="Vite 5.4" />
  <img src="https://img.shields.io/badge/Element%20Plus-2.14-409EFF?style=flat-square&logo=elementplus" alt="Element Plus 2.14" />
  <img src="https://img.shields.io/badge/Pinia-2.3-yellow?style=flat-square" alt="Pinia 2.3" />
  <img src="https://img.shields.io/badge/pnpm-workspace-F69220?style=flat-square&logo=pnpm" alt="pnpm workspace" />
</p>

---

## 目录

- [项目介绍](#项目介绍)
- [界面预览](#界面预览)
- [双端架构](#双端架构)
- [功能清单](#功能清单)
- [技术选型](#技术选型)
- [项目结构](#项目结构)
- [快速开始](#快速开始)
- [工程约定](#工程约定)
- [设计系统](#设计系统)
- [部署](#部署)
- [接口与错误码](#接口与错误码)

---

## 项目介绍

MindForge Web 是 MindForge AI（心铸智聘）的前端工程，用 pnpm workspace 管理两个应用与一个共享包，同时驱动**面向求职者的工作台**与**面向运营的管理后台**。

### 为什么把求职做成一个工作台

求职是长周期、多环节的事，但现实里它被切碎了：

- **上下文反复粘贴**：简历在一个工具改、职位在表格里跟、面试题在别处刷、面经存在笔记软件。每换一个工具就要重新交代一遍背景。
- **AI 建议不可验证**：普通对话框给的建议没有出处，用户没法判断这段改写是不是编的、这道题的答案对不对。
- **慢任务容易丢**：简历深度改写、整套面试出题、报告生成动辄几十秒到几分钟，切个页面回来进度就没了。
- **前后端契约漂移**：两个端分开维护时，类型、鉴权、错误码、设计规范会各自跑偏。

MindForge 的做法是把这些收进同一个上下文：简历、职位、面试、知识库共用一份资料，AI 的每个建议都能回到原文，慢任务在后台跑、切页不丢。

---

## 界面预览

### 公开首页

默认浅色主题（可一键切换深色），访客不登录也能看完整的产品介绍；首屏带天气关怀卡片，按访客所在时区、星期与明日天气推荐关怀语和动态指标。

![公开首页](docs/screenshots/landing-hero.webp)

### 求职流程：从简历到 Offer 一条线

四步的数据互相衔接，不用重复填写，也不会在切换工具时丢掉上下文。

![求职流程](docs/screenshots/landing-flow.webp)

### 功能总览：需要的工具已经放在一起

六项能力围绕一次完整的求职过程设计，而不是把功能堆在一个页面。

![功能总览](docs/screenshots/landing-features.webp)

### 工作台

问候语按访客当前时段自动切换，日期跟随系统时间；在投职位、面试均分、待攻克错题与 Offer 转化率集中在一屏，往下是正在推进的职位、今日行动、求职流程漏斗与近期日程。

![工作台](docs/screenshots/workspace.webp)

### 简历结构化对照

左原文、右结构化字段双向锚定；支持靶向改写、ATS 跑分与 PDF 导出。

![简历结构化对照](docs/screenshots/resume-structured.webp)

### 投递看板

看板、日历、卡片三视图切换；卡片聚合匹配指数与跟进备注，邀约可从截图或邮件一键识别入历。

![投递看板](docs/screenshots/kanban.webp)

### 面试复盘报告

五维雷达（技术深度、沟通表达、问题解决、工程规范、岗位契合）+ 逐题点评 + 错题重练。缺值的维度不画，不拿别的分数顶替。

![面试复盘报告](docs/screenshots/interview-report.webp)

---

## 双端架构

| 子包              | 面向用户   | 开发端口 | 路由基准  | 职责                                                                     |
| :---------------- | :--------- | :------- | :-------- | :----------------------------------------------------------------------- |
| `apps/user`       | 求职者     | `5173`   | `/`       | 公开首页、工作台、简历、职位、面试、Offer、薪酬、知识库、AI 问答         |
| `apps/admin`      | 运营与运维 | `5174`   | `/admin/` | 数据大盘、用户与 RBAC、知识库治理、模型路由、Prompt 版本管理、用量与告警 |
| `packages/shared` | 双端公共   | —        | —         | 类型契约、HTTP 内核、Token 轮换、权限码、设计 Token 与主题样式           |

两个应用同源部署：nginx 先匹配 `/admin/` 分流给管理端，其余归用户端。因此 localStorage 前缀必须区分（`mf_user_` / `mf_admin_`），否则登录态会互相覆盖。

---

## 功能清单

### 用户端（21 个页面视图 + 10 个工作台子组件，11 项进菜单）

| 功能       | 路由          | 说明                                                        |
| :--------- | :------------ | :---------------------------------------------------------- |
| 公开首页   | `/`           | 默认浅色落地页（可切深色），含天气关怀卡片，访客可见        |
| 工作台     | `/workspace`  | 问候与日期自动更新、备战态势、成长曲线、AI 额度告急提示、慢任务状态 |
| 我的简历   | `/resumes`    | 上传解析、原文与结构化双栏对照、AI 改写、ATS 跑分、PDF 导出 |
| 目标职位   | `/jobs`       | 看板 / 日历 / 卡片三视图、JD 解析、简历与 JD 匹配、邀约识别 |
| 模拟面试   | `/interviews` | 创建 → 出题 → 逐题作答 → 报告 → 错题重练五步流程            |
| Offer 对比 | `/offers`     | 薪酬、技术、品牌、WLB、通勤五维加权，滑块实时重算           |
| 薪酬测算   | `/salary`     | 按城市 / 岗位 / 年限 / 学历 / 技能给出 P25 / P50 / P75      |
| 知识库     | `/knowledge`  | 文档上传、三阶段解析进度、自动刷新、批量操作                |
| 知识搜索   | `/search`     | 向量语义检索（只查不生成），带相关度与命中高亮              |
| AI 问答    | `/chat`       | SSE 流式输出、引用溯源、回答风格切换、降级提示              |
| 最近删除   | `/recycle-bin` | 回收站查看与恢复，低频但救命的删除找回入口                 |
| 个人资料   | `/profile`    | 昵称与头像，上传即生效                                      |

另有简历 / 职位 / 面试间 / 知识库四个详情页（只能从列表进入）、登录、注册、找回密码、403、404。

### 管理端（17 个视图文件，14 项进菜单）

| 功能         | 路由               | 说明                                         |
| :----------- | :----------------- | :------------------------------------------- |
| 首页         | `/dashboard`       | 聚合计数、AI 运行态势、告警联动              |
| 用户管理     | `/users`           | 增删改、分配角色、启禁用、详情抽屉、批量操作 |
| 角色权限     | `/roles`           | 角色增删改与权限分组勾选                     |
| 知识库       | `/knowledge-bases` | 官方公域智库管理                             |
| 文档         | `/documents`       | 状态修改、重试、分块查看、网页导入           |
| AI 配置      | `/ai-models`       | 供应商、Key、速率上限                        |
| AI 成本防护  | `/ai-guard`        | 配额、限流与成本防护开关                     |
| Agent        | `/agent`           | 工具与 Skills 配置、MCP 导入                 |
| 审计日志     | `/audit-logs`      | 筛选与 CSV 导出                              |
| Prompt       | `/prompts`         | 场景 → 变体 → 版本，支持发布与回滚           |
| AI 用量      | `/usage`           | 按天、按场景、按模型统计                     |
| 性能监控     | `/perf-metrics`    | 接口耗时、类型汇总与趋势                     |
| 高危告警     | `/alerts`          | 筛选、批量已读、顶栏未读角标                 |
| 设计规范     | `/style-guide`     | 深浅两套对照，开发自用                       |

---

## 技术选型

| 类别   | 技术                       | 版本   |
| :----- | :------------------------- | :----- |
| 框架   | Vue（组合式 API）          | 3.5.x  |
| 语言   | TypeScript                 | 5.6.x  |
| 构建   | Vite                       | 5.4.x  |
| 状态   | Pinia                      | 2.3.x  |
| 路由   | Vue Router（History 模式） | 4.6.x  |
| UI     | Element Plus（按需引入）   | 2.14.x |
| 图表   | ECharts（模块化按需）      | 6.1.x  |
| 包管理 | pnpm workspace             | 12.x   |

---

## 项目结构

```text
mindforge-web/
├── apps/
│   ├── user/                 求职者端
│   │   ├── public/           favicon、OG 分享图、示例简历、theme-init.js（首屏主题）
│   │   └── src/
│   │       ├── api/          按后端 Controller 分模块
│   │       ├── components/   跨页面组件（AI 等待面板、慢任务通知、列表骨架）
│   │       ├── composables/  慢任务、自动刷新、倒计时、二次确认、批量选择
│   │       ├── directives/   v-reveal 滚动浮现
│   │       ├── features/     landing / chat / interview / job / knowledge / motion
│   │       │                 offer / profile / resume / salary 领域模块
│   │       ├── layouts/      UserLayout
│   │       ├── router/       路由与权限守卫
│   │       ├── stores/       auth / theme
│   │       ├── styles/       页面级样式、路由过渡与 v-reveal
│   │       └── views/        21 个页面视图 + workspace 子组件
│   └── admin/                运营管理端（结构同上，base 为 /admin/）
├── packages/
│   └── shared/
│       ├── src/              类型契约（types 按业务域拆分）、HTTP 内核、权限码、主题与格式化
│       └── styles/           tokens / theme-light / theme-dark / glass / aurora / element-plus
├── deploy/                   nginx 配置与容器编排
├── docs/                     交接文档与界面截图（亮色主题）
└── pnpm-workspace.yaml
```

---

## 快速开始

### 环境

- Node.js >= 20
- pnpm `12.x`（`packageManager` 锁定 `12.10.1`，可通过 `corepack enable pnpm` 启用）

### 安装与启动

```bash
corepack enable pnpm
pnpm install

pnpm dev          # 同时启动两端
pnpm dev:user     # 仅用户端  http://localhost:5173/
pnpm dev:admin    # 仅管理端  http://localhost:5174/admin/
```

开发模式下 Vite 把 `/api` 反向代理到 `http://localhost:8080/api`，本地不用处理跨域。

### 检查与构建

```bash
pnpm typecheck      # vue-tsc 类型检查
pnpm lint           # ESLint
pnpm format:check   # Prettier 只检查
pnpm test           # Vitest 全量单测（47 个文件 / 352 条）
pnpm test:coverage  # 带 v8 覆盖率门槛（行/语句 95%、分支 86%、函数 90%）
pnpm build:user     # 输出 apps/user/dist
pnpm build:admin    # 输出 apps/admin/dist
```

CI 会依次执行 lint、typecheck、带覆盖率的 Vitest 和生产构建（见 `.github/workflows/ci.yml`）。

构建产物可用 `npx vite preview` 验证（`apps/user` 下已配好 preview 代理）。

---

## 工程约定

1. **单飞 Token 刷新**：并发 401 时只允许一个请求去换票，其余排队重放。多个同时刷新会被后端判为重放，整条会话被撤销。
2. **登录接口跳过刷新**：密码错误返回的也是 401，不跳过会被当成「会话过期」，用户看到的是错的提示。
3. **大整数 ID 一律 `string`**：雪花 ID 超过 JS 安全整数范围，用 number 会静默丢精度。
4. **存储前缀隔离**：`mf_user_` 与 `mf_admin_` 分开，同源部署不串号。
5. **卡片内的弹窗必须 `append-to-body`**：玻璃效果会让卡片成为 containing block，弹窗会被裁切。
6. **SSE 必须关缓冲**：nginx 层 `proxy_buffering off`，否则前端收不到逐 token 输出。
7. **注释写「为什么」**：代码本身说明做什么，注释留给「为什么这么定、踩过什么坑」。
8. **页面颜色用 `var(--mf-*)`**：不写死色值，主题切换才能只换值不换名。
9. **加载遮罩走 `--mf-mask-color`**：Element Plus 默认遮罩是 90% 白，暗色下切页 `v-loading` 会整块闪白，已映射为 `--mf-mask-color`（暗色 74% 深底 / 浅色 82% 白）。
10. **路由过渡只用 opacity + transform**：不要给页面根节点加 `filter: blur()`，父级 filter 会让子元素 `backdrop-filter` 失效并加重闪烁。

---

## 设计系统

分三层，不要混用：

```text
背景层   body 多层径向渐变壁纸 —— 铺满视口
内容层   卡片 / 表格 / 正文 —— 保持较不透明，保证可读
玻璃层   侧边栏 / 顶栏 / 弹窗 / 下拉 —— Liquid Glass，仅用于功能层
```

样式文件在 `packages/shared/styles/`：

- `tokens.css` 间距、圆角、字号、动效、玻璃强度
- `theme-light.css` / `theme-dark.css` 两套主题变量（两端默认浅色，用户端可切深色）
- `glass.css` 玻璃工具类与三档无障碍降级
- `aurora.css` 背景壁纸（暗色环境光晕已收敛，避免糊成脏棕）
- `element-plus.css` 把 token 映射到 Element Plus 变量（含 `--el-mask-color` 加载遮罩）

主题切换三处缺一不可：`index.html` 外链脚本（`public/theme-init.js`，防首屏闪烁）、`stores/theme.ts`（持久化）、`main.ts`（进应用时创建 store）。用户端与管理端默认均为浅色；用户端存储键为 `mf_user_theme_v2`（旧版默认深色的 `mf_user_theme` 已弃用，避免老访客被旧默认值锁在深色）。

---

## 部署

`deploy/` 下有两份 nginx 配置：

- `nginx.conf` —— 通用模板
- `nginx.prod.conf` —— 生产模板，含内部 API 拦截、上传体积对齐、SSE 超时

关键点：

- `/admin/` 走管理端，其余走用户端，`try_files` 回退到各自的 `index.html`
- `index.html` 禁止缓存，带 hash 的静态资源长期缓存
- `/api/internal/` 直接 403，不对外暴露
- AI 长接口 `proxy_read_timeout 660s`，SSE 关闭缓冲

---

## 接口与错误码

- Java 后端文档：`http://localhost:8080/doc.html`
- AI 服务文档：`http://localhost:8000/docs`
- 公开天气关怀：`GET /api/app/weather/care`（免登录，按访客 IP 时区与明日天气返回关怀语候选池和动态指标，失败返回 `available=false`）
- 统一响应：`{ code, message, data, traceId }`，`code === 0` 为成功

错误码分流：

```text
401xx → 自动刷新 token；失败则清登录态并跳登录
40301 → 无权限
40304 → 高危操作需二次确认，带 X-Confirm-Token 重发
42901 → 接口限流（后端同时下发 Retry-After: 60）
42904 → 验证码 60 秒冷却
502xx → AI 服务异常
```

---

## 许可证

仓库当前未附带开源许可证文件。如需对外开源，请先补充 `LICENSE` 并在此声明授权方式；在此之前默认保留所有权利。
