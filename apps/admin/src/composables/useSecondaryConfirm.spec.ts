import { beforeEach, describe, expect, it, vi } from 'vitest'

const { promptMock, issueConfirmTokenMock } = vi.hoisted(() => ({
  promptMock: vi.fn(),
  issueConfirmTokenMock: vi.fn(),
}))

vi.mock('element-plus', () => ({
  ElMessageBox: { prompt: promptMock, confirm: vi.fn(), alert: vi.fn() },
  ElMessage: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}))
vi.mock('@/api/auth', () => ({
  authApi: { issueConfirmToken: issueConfirmTokenMock },
}))

import { useSecondaryConfirm } from './useSecondaryConfirm'

/**
 * 管理端高危操作（删用户 / 删角色等）的二次确认协议与用户端相同：
 * 弹窗收密码 → 换一次性 confirmToken → 透传给真正接口。取消和空密码都不能发请求。
 */
describe('useSecondaryConfirm（管理端）', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('用户取消：不换凭据、不执行 action', async () => {
    promptMock.mockRejectedValueOnce(new Error('cancel'))
    const action = vi.fn()

    const result = await useSecondaryConfirm().runConfirm({ message: '将删除用户', action })

    expect(result).toEqual({ ok: false })
    expect(promptMock).toHaveBeenCalledWith(
      '将删除用户',
      '高危操作二次确认',
      expect.objectContaining({ inputType: 'password' }),
    )
    expect(issueConfirmTokenMock).not.toHaveBeenCalled()
    expect(action).not.toHaveBeenCalled()
  })

  it('空密码校验拦在本地', async () => {
    promptMock.mockRejectedValueOnce(new Error('cancel'))
    await useSecondaryConfirm().runConfirm({ message: 'x', action: vi.fn() })

    const options = promptMock.mock.calls[0][2] as { inputValidator: (v: string) => unknown }
    expect(options.inputValidator('   ')).toBe('请输入密码')
    expect(options.inputValidator('ok')).toBe(true)
  })

  it('输入密码后换凭据并透传给 action，返回执行结果', async () => {
    promptMock.mockResolvedValueOnce({ value: 'Admin@123' })
    issueConfirmTokenMock.mockResolvedValueOnce({ confirmToken: 'ct-admin' })
    const action = vi.fn().mockResolvedValue(undefined)

    const result = await useSecondaryConfirm().runConfirm({
      message: '将删除用户',
      title: '删除确认',
      action,
    })

    expect(promptMock.mock.calls[0][1]).toBe('删除确认')
    expect(issueConfirmTokenMock).toHaveBeenCalledWith('Admin@123')
    expect(action).toHaveBeenCalledWith('ct-admin')
    expect(result).toEqual({ ok: true, value: undefined })
  })

  it('密码错误时错误向上抛且不执行 action', async () => {
    promptMock.mockResolvedValueOnce({ value: 'wrong' })
    issueConfirmTokenMock.mockRejectedValueOnce(new Error('密码错误'))
    const action = vi.fn()

    await expect(
      useSecondaryConfirm().runConfirm({ message: 'x', action }),
    ).rejects.toThrow('密码错误')
    expect(action).not.toHaveBeenCalled()
  })
})
