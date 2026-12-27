import type { LoginDTO, LoginVO, UserInfoVO } from '@mindforge/shared'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { loginMock, meMock, logoutMock } = vi.hoisted(() => ({
  loginMock: vi.fn(),
  meMock: vi.fn(),
  logoutMock: vi.fn(),
}))

vi.mock('@/api/auth', () => ({
  authApi: { login: loginMock, me: meMock, logout: logoutMock },
}))

import { tokenStore } from '@/api'

import { useAuthStore } from './auth'

function makeUser(overrides: Partial<UserInfoVO> = {}): UserInfoVO {
  return {
    id: '1',
    username: 'admin',
    nickname: '管理员',
    avatarUrl: null,
    roles: ['SUPER_ADMIN'],
    permissions: ['admin:user:list'],
    ...overrides,
  }
}

function makeLoginVO(user: UserInfoVO = makeUser()): LoginVO {
  return { accessToken: 'admin-access', refreshToken: 'admin-refresh', expiresIn: 1800, user }
}

describe('useAuthStore（管理端）', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('login 后 token 写入 mf_admin_ 前缀，不碰用户端的 mf_user_ 键', async () => {
    loginMock.mockResolvedValue(makeLoginVO())
    const auth = useAuthStore()

    await auth.login({ username: 'admin', password: 'pwd' } as LoginDTO)

    expect(localStorage.getItem('mf_admin_access_token')).toBe('admin-access')
    expect(localStorage.getItem('mf_admin_refresh_token')).toBe('admin-refresh')
    expect(localStorage.getItem('mf_user_access_token')).toBeNull()
    expect(auth.isLoggedIn).toBe(true)
    expect(auth.loaded).toBe(true)
  })

  it('can()：按授权码判断，SUPER_ADMIN 直接放行', async () => {
    loginMock.mockResolvedValueOnce(
      makeLoginVO(makeUser({ roles: ['ADMIN'], permissions: ['admin:user:list'] })),
    )
    const auth = useAuthStore()
    await auth.login({ username: 'admin', password: 'pwd' } as LoginDTO)
    expect(auth.can('admin:user:list')).toBe(true)
    expect(auth.can('admin:user:delete')).toBe(false)

    auth.reset()
    loginMock.mockResolvedValueOnce(
      makeLoginVO(makeUser({ roles: ['SUPER_ADMIN'], permissions: [] })),
    )
    await auth.login({ username: 'admin', password: 'pwd' } as LoginDTO)
    expect(auth.can('admin:user:delete')).toBe(true)
  })

  it('fetchMe 拉取当前用户；logout 无论接口成败都清空本地状态', async () => {
    meMock.mockResolvedValue(makeUser())
    const auth = useAuthStore()

    await auth.fetchMe()
    expect(auth.loaded).toBe(true)
    expect(auth.user?.username).toBe('admin')

    tokenStore.save({ accessToken: 'a', refreshToken: 'r', expiresIn: 1800 })
    logoutMock.mockRejectedValue(new Error('network'))
    await auth.logout()

    expect(logoutMock).toHaveBeenCalledWith('r')
    expect(tokenStore.getAccess()).toBeNull()
    expect(auth.user).toBeNull()
    expect(auth.loaded).toBe(false)
  })

  it('logout 没有 refreshToken 时不调接口', async () => {
    const auth = useAuthStore()
    auth.user = makeUser()

    await auth.logout()

    expect(logoutMock).not.toHaveBeenCalled()
    expect(auth.user).toBeNull()
  })
})
