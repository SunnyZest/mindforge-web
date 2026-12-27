/**
 * 用户端：回收站。
 *
 * 从原 `types.ts` 按业务域拆出；对外仍由 `types/index.ts` 统一导出，
 * 使用方继续 `import type { ... } from '@mindforge/shared'`。
 */

/** 回收站支持的资源类型（一期只有这两种：删除时没有物理清理，恢复是完整的） */
export type RecycleResourceType = 'OFFER' | 'JOB_EVENT'

/** 回收站记录 */
export interface RecycleBinVO {
  /** 回收站记录 id —— 恢复与彻底删除都用它，**不是**原资源 id */
  id: string
  resourceType: RecycleResourceType
  /** 类型中文名（服务端给，前端不自己映射，避免两处维护） */
  resourceTypeName: string
  /** 原资源 id */
  resourceId: string
  /** 展示名（公司名 / 日程标题） */
  title: string
  deletedAt: string
  /** 到期时间，过了就不能再恢复 */
  expireAt: string
  /** 剩余可恢复天数，0 表示今天到期 */
  remainingDays: number
}

/**
 * 恢复操作的结果。
 *
 * ⚠️ `complete=false` 表示**关联数据没回来**（职位缺技能、面试缺题目、对话缺消息），
 * 只有主记录被还原。前端必须提示 warning，不能报成功 ——
 * 否则用户要打开详情才发现少了一半。
 */
export interface RecycleRestoreResultVO {
  complete: boolean
  /** 不完整时的说明；完整时为 null */
  warning: string | null
}
