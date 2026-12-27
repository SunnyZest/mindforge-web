import { vi } from 'vitest'

/**
 * 生产环境里 `ElMessage` / `ElMessageBox` 由 unplugin-auto-import 注入，源码中不写 import。
 * 测试环境不加载自动导入插件，所以把它们挂到 globalThis 上 —— 源码里的同名自由变量
 * 就能在运行时解析到这两个对象，用例通过本模块持有的同一份引用做断言。
 *
 * 注意：只在用例里断言「有没有提示、提示了什么」，不测 Element Plus 自身的弹窗样式。
 */
export const elMessage = {
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
  warning: vi.fn(),
  closeAll: vi.fn(),
}

export const elMessageBox = {
  confirm: vi.fn(),
  prompt: vi.fn(),
  alert: vi.fn(),
}

Object.assign(globalThis, { ElMessage: elMessage, ElMessageBox: elMessageBox })
