/**
 * 认证、注册与本机用户资料。
 *
 * 从原 `types.ts` 按业务域拆出；对外仍由 `types/index.ts` 统一导出，
 * 使用方继续 `import type { ... } from '@mindforge/shared'`。
 */

/** 当前登录用户（Java 的 `UserInfoVO`） */
export interface UserInfoVO {
  id: string
  username: string
  nickname: string | null
  /**
   * 头像地址，未设置为 null。
   *
   * ⚠️ 后端给的是**后端路径** `/api/app/avatars/{fileId}`，直接塞给 `<img>` / `<el-avatar>` 的 `src` 即可。
   *    那个读取接口是**公开**的（img 标签带不上 Authorization 头），每次请求 302 跳到现签的 OSS URL。
   *    再上传一次会拿到新的 fileId，所以 URL 会跟着变，不需要手动破缓存。
   */
  avatarUrl: string | null
  /** 角色 code，如 SUPER_ADMIN / ADMIN / USER */
  roles: string[]
  /** 权限码，如 admin:user:list —— 前端拿它决定菜单和按钮显不显示 */
  permissions: string[]
}

/** 登录返回（Java 的 `LoginVO`） */
export interface LoginVO {
  accessToken: string
  refreshToken: string
  /** accessToken 有效期（秒）。后端现在是 30 分钟 —— 刻意设短，靠刷新续期 */
  expiresIn: number
  user: UserInfoVO
}

/** 刷新 token 返回（Java 的 `TokenVO`） */
export interface TokenVO {
  accessToken: string
  refreshToken: string
  expiresIn: number
}

export interface LoginDTO {
  /**
   * 登录标识：用户名或邮箱。
   *
   * 后端 `CustomUserDetailsService` 先按用户名查，查不到且含 `@` 再按邮箱查 ——
   * 所以前端不需要告诉后端「我用哪种」，只需要按选择的模式做格式校验。
   * 上限 64（`user.email varchar(64)`）；用户名本身仍是 3-32。
   */
  username: string
  password: string
}

/**
 * 用户端注册（Java 的 `RegisterDTO`）。
 *
 * ⚠️ 长度约束是照后端注解抄的（`@Size`），改后端时要一起改 ——
 *    前端只是提前拦一下，后端那层才是真校验。
 */
export interface RegisterDTO {
  /** 3~32 位 */
  username: string
  /**
   * 必填。
   *
   * ★ 2026-10-18 起注册必须先证明「你拥有这个邮箱」：
   * 先调 `sendVerificationCode({ scene: 'REGISTER' })`，用户收信后把码一起提交。
   */
  email: string
  /** 邮箱验证码（scene = REGISTER），6 位 */
  code: string
  /** 6~64 位 */
  password: string
}

/** 验证码通道。短信还没开通，后端会明确报「通道尚未开通」 */
export type VerificationChannel = 'EMAIL' | 'SMS'

/**
 * 验证码场景。
 *
 * - REGISTER：注册
 * - RESET_PASSWORD：忘记密码（找回）
 *
 * ⚠️ 登录后的「修改密码」不需要验证码 —— 那条路径只验原密码。
 */
export type VerificationScene = 'REGISTER' | 'RESET_PASSWORD'

/** 发送验证码（Java 的 `SendVerificationCodeDTO`） */
export interface SendVerificationCodeDTO {
  channel: VerificationChannel
  /** 邮箱地址（SMS 时是手机号） */
  target: string
  scene: VerificationScene
}

/** 找回密码（Java 的 `ResetPasswordDTO`）—— 未登录可用 */
export interface ResetPasswordDTO {
  email: string
  /** 邮箱验证码（scene = RESET_PASSWORD） */
  code: string
  /** 6~64 位 */
  newPassword: string
}

/** 修改密码（Java 的 `ChangePasswordDTO`）—— 用户端和管理端共用这个形状 */
export interface ChangePasswordDTO {
  oldPassword: string
  /** 6~64 位 */
  newPassword: string
}

/** 个人资料（Java 的 `UserProfileVO`） */
export interface UserProfileVO {
  id: string
  username: string
  nickname: string | null
  email: string | null
  phone: string | null
  avatarUrl: string | null
  /** 1 正常 / 0 禁用 */
  status: number
  /** 是否接收日程邮件提醒：1 开启 / 0 关闭（老数据兜底为 1，与库里的 DEFAULT 1 一致） */
  reminderEnabled: number
  createdAt: string | null
}

/** 修改个人资料（Java 的 `UserProfileUpdateDTO`）—— 三个字段都可空，传了才改 */
export interface UserProfileUpdateDTO {
  /** 最长 64 */
  nickname?: string
  /** 最长 500 */
  avatarUrl?: string
  /**
   * 日程邮件提醒开关。
   *
   * ⚠️ 这里是 Boolean，VO 里是 Integer（0/1）—— 后端自己做了转换，
   *    别在前端把 true/false 当数字传，也别把 1/0 当布尔传。
   */
  reminderEnabled?: boolean
}
