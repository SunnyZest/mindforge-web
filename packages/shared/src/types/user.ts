/**
 * 管理端：用户、角色与权限。
 *
 * 从原 `types.ts` 按业务域拆出；对外仍由 `types/index.ts` 统一导出，
 * 使用方继续 `import type { ... } from '@mindforge/shared'`。
 */

import type { PageQuery } from './common'

/** 用户列表行（Java 的 `UserSummaryVO`） */
export interface UserSummaryVO {
  id: string
  username: string
  nickname: string | null
  email: string | null
  phone: string | null
  avatarUrl: string | null
  /** 1 启用 / 0 禁用 */
  status: number
  roles: string[]
  lastLoginAt: string | null
  createdAt: string | null
}

/** 用户列表的查询参数（比通用分页多两个筛选） */
export interface UserListQuery extends PageQuery {
  /** 1 启用 / 0 禁用；不传 = 全部 */
  status?: number
  /** 角色 code；不传 = 全部 */
  role?: string
}

/** 管理端用户详情里的角色项（Java 的 `AdminUserRoleVO`） */
export interface AdminUserRoleVO {
  /** 雪花 ID 字符串 */
  roleId: string
  /** 角色 code，如 ADMIN */
  roleCode: string
  /** 角色名称，如 管理员 */
  roleName: string
}

/**
 * 管理端用户详情（Java 的 `AdminUserDetailVO`）。
 *
 * ★ 它是「列表行 + 增量」，不是用户端的 `UserInfoVO`。后端刻意分成了两个 VO：
 *   `UserInfoVO` 被 `/app/auth/me` 复用，往它里面塞 `failedLoginCount` 这类字段
 *   等于把管理端信息发给用户端。
 * ★ 所有字段都由详情接口一次给全 —— 不必再拿列表行来拼。
 */
export interface AdminUserDetailVO {
  id: string
  username: string
  nickname: string | null
  email: string | null
  phone: string | null
  avatarUrl: string | null
  /** 1 启用 / 0 禁用 */
  status: number
  /** 角色 code 列表（与列表接口同形） */
  roles: string[]
  /** 角色明细，带 roleId 与角色名 */
  roleItems: AdminUserRoleVO[]
  /** 有效权限码（多角色取并集后的结果） */
  permissions: string[]
  /** 最后登录时间；该功能上线前的历史数据为 null */
  lastLoginAt: string | null
  /** 最后登录 IP；历史数据为 null */
  lastLoginIp: string | null
  createdAt: string | null
  /** 当前窗口内的登录失败次数（登录成功即清零，不是历史累计） */
  failedLoginCount: number
  /** 账号剩余锁定秒数，0 表示未锁定 */
  loginLockRemainingSeconds: number
  knowledgeBaseCount: number
  documentCount: number
  resumeCount: number
  interviewCount: number
  jobCount: number
  /** 存储占用（字节，只算未删除的文件） */
  storageBytes: number
}

/* ============================================================
   管理端 · 用户管理（写操作）
   ============================================================ */

export interface AdminUserCreateDTO {
  username: string
  email?: string
  password: string
  /** 昵称；不传则后端默认与用户名相同 */
  nickname?: string
  /**
   * 角色 id 列表（雪花 ID 字符串）；不传或为空则只绑定默认角色 USER。
   */
  roleIds?: Array<string | number>
}

export interface UserUpdateDTO {
  nickname?: string
  email?: string
  phone?: string
  avatarUrl?: string
}

export interface UserStatusDTO {
  /** 1 启用 / 0 禁用 */
  status: number
}

export interface AssignRolesDTO {
  /** 传空数组 = 清空该用户所有角色（雪花 ID 字符串数组） */
  roleIds: Array<string | number>
}

/* ============================================================
   管理端 · 角色与权限
   ============================================================ */

/** 角色（Java 的 `RoleVO`） */
export interface RoleVO {
  id: string
  name: string
  /** 角色 code，如 ADMIN */
  code: string
  description: string | null
  /** 1 启用 / 0 禁用 */
  status: number
  /** 已绑定的权限数量 */
  permissionCount: number
  /** 内置角色 —— 后端不允许删除 */
  builtin: boolean
  createdAt: string | null
}

/** 权限项（Java 的 `PermissionVO`） */
export interface PermissionVO {
  id: string
  name: string
  /** 权限码，如 admin:user:list */
  code: string
  type: string | null
  /** 接口路径 */
  path: string | null
  /** HTTP 方法 */
  method: string | null
  description: string | null
}

export interface RoleCreateDTO {
  name: string
  /** 仅大写字母 / 数字 / 下划线，且以大写字母开头 */
  code: string
  description?: string
}

export interface RoleUpdateDTO {
  name?: string
  description?: string
  status?: number
}

export interface AssignPermissionsDTO {
  /** 传空数组 = 清空该角色所有权限（雪花 ID 字符串数组） */
  permissionIds: Array<string | number>
}

/* ============================================================
   管理端 · 知识库 / 文档 / 分块
   ============================================================ */
