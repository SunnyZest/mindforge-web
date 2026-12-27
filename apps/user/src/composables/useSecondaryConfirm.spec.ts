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
 * 高危操作二次确认的协议是：本地弹窗收密码 → POST /app/auth/confirm-token 换一次性 token
 * → 把 token 透传给真正的接口。密码只发这一次，且取消/空密码不能发请求。
 */
describe('useSecondaryConfirm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('用户取消弹窗：不换 token、不执行操作，返回 { ok: false }', async () => {
    promptMock.mockRejectedValueOnce(new Error('cancel'))
    const action = vi.fn()

    const result = await useSecondaryConfirm().runConfirm({ message: '将永久删除', action })

    expect(result).toEqual({ ok: false })
    expect(promptMock).toHaveBeenCalledWith(
      '将永久删除',
      '高危操作二次确认',
      expect.objectContaining({
        type: 'warning',
        confirmButtonText: '确认执行',
        cancelButtonText: '取消',
        inputType: 'password',
      }),
    )
    expect(issueConfirmTokenMock).not.toHaveBeenCalled()
    expect(action).not.toHaveBeenCalled()
  })

  it('输入框校验：空密码直接拦在本地，不发请求', async () => {
    promptMock.mockRejectedValueOnce(new Error('cancel'))
    await useSecondaryConfirm().runConfirm({ message: 'x', action: vi.fn() })

    const options = promptMock.mock.calls[0][2] as { inputValidator: (v: string) => unknown }
    expect(options.inputValidator('')).toBe('请输入密码')
    expect(options.inputValidator('   ')).toBe('请输入密码')
    expect(options.inputValidator('Abc@12345')).toBe(true)
  })

  it('输入密码后先换一次性凭据，再拿着凭据调 action 并返回结果', async () => {
    promptMock.mockResolvedValueOnce({ value: 'Abc@12345' })
    issueConfirmTokenMock.mockResolvedValueOnce({ confirmToken: 'ct-1', expiresIn: 300 })
    const action = vi.fn().mockResolvedValue({ purged: true })

    const result = await useSecondaryConfirm().runConfirm({
      message: '将永久删除',
      title: '彻底删除',
      action,
    })

    expect(promptMock.mock.calls[0][1]).toBe('彻底删除')
    expect(issueConfirmTokenMock).toHaveBeenCalledWith('Abc@12345')
    expect(action).toHaveBeenCalledWith('ct-1')
    expect(result).toEqual({ ok: true, value: { purged: true } })
  })

  it('密码错误（换凭据抛 BizError）：错误向上抛给调用方提示，action 不执行', async () => {
    promptMock.mockResolvedValueOnce({ value: 'wrong' })
    issueConfirmTokenMock.mockRejectedValueOnce(new Error('密码错误'))
    const action = vi.fn()

    await expect(
      useSecondaryConfirm().runConfirm({ message: 'x', action }),
    ).rejects.toThrow('密码错误')

    expect(action).not.toHaveBeenCalled()
  })

  it('action 执行失败：错误原样向上抛，不吞掉', async () => {
    promptMock.mockResolvedValueOnce({ value: 'Abc@12345' })
    issueConfirmTokenMock.mockResolvedValueOnce({ confirmToken: 'ct-1' })
    const action = vi.fn().mockRejectedValueOnce(new Error('删除失败'))

    await expect(
      useSecondaryConfirm().runConfirm({ message: 'x', action }),
    ).rejects.toThrow('删除失败')

    expect(action).toHaveBeenCalledWith('ct-1')
  })
})
