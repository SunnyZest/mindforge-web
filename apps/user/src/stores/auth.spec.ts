import type { LoginDTO, LoginVO, UserInfoVO } from '@mindforge/shared'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useAuthStore } from './auth'

const { loginMock, meMock, logoutMock } = vi.hoisted(() => ({
  loginMock: vi.fn(),
  meMock: vi.fn(),
  logoutMock: vi.fn(),
}))

vi.mock('@/api/auth', () => ({
  authApi: { login: loginMock, me: meMock, logout: logoutMock },
}))

import { tokenStore } from '@/api'

function makeUser(overrides: Partial<UserInfoVO> = {}): UserInfoVO {
  return {
    id: '1001',
    username: 'zhangsan',
    nickname: '张三',
    avatarUrl: null,
    roles: ['USER'],
    permissions: ['app:resume:read', 'app:job:read'],
    ...overrides,
  }
}

function makeLoginVO(user: UserInfoVO = makeUser()): LoginVO {
  return { accessToken: 'access-1', refreshToken: 'refresh-1', expiresIn: 1800, user }
}

describe('useAuthStore（用户端）', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('login 成功后：token 落到带前缀的 localStorage，用户态与 loaded 就位', async () => {
    loginMock.mockResolvedValue(makeLoginVO())
    const auth = useAuthStore()

    await auth.login({ username: 'zhangsan', password: 'pwd' } as LoginDTO)

    expect(loginMock).toHaveBeenCalledWith({ username: 'zhangsan', password: 'pwd' })
    expect(localStorage.getItem('mf_user_access_token')).toBe('access-1')
    expect(localStorage.getItem('mf_user_refresh_token')).toBe('refresh-1')
    expect(auth.isLoggedIn).toBe(true)
    expect(auth.loaded).toBe(true)
    expect(auth.displayName).toBe('张三')
  })

  it('login 失败时不写 token、不置登录态', async () => {
    loginMock.mockRejectedValue(new Error('用户名或密码错误'))
    const auth = useAuthStore()

    await expect(auth.login({ username: 'zhangsan', password: 'bad' } as LoginDTO)).rejects.toThrow()

    expect(localStorage.getItem('mf_user_access_token')).toBeNull()
    expect(auth.isLoggedIn).toBe(false)
    expect(auth.loaded).toBe(false)
  })

  it('can()：按授权码判断；SUPER_ADMIN 直接放行', async () => {
    loginMock.mockResolvedValueOnce(makeLoginVO())
    const auth = useAuthStore()
    await auth.login({ username: 'zhangsan', password: 'pwd' } as LoginDTO)

    expect(auth.can('app:resume:read')).toBe(true)
    expect(auth.can('app:offer:write')).toBe(false)

    auth.reset()
    loginMock.mockResolvedValueOnce(makeLoginVO(makeUser({ roles: ['SUPER_ADMIN'], permissions: [] })))
    await auth.login({ username: 'admin', password: 'pwd' } as LoginDTO)
    expect(auth.can('app:offer:write')).toBe(true)
  })

  it('hasUserSideAccess：只挂了管理端权限的账号在用户端应判为无业务权限', async () => {
    loginMock.mockResolvedValueOnce(
      makeLoginVO(makeUser({ roles: ['ADMIN'], permissions: ['admin:user:list', 'admin:role:list'] })),
    )
    const auth = useAuthStore()
    await auth.login({ username: 'admin', password: 'pwd' } as LoginDTO)

    expect(auth.hasUserSideAccess).toBe(false)

    auth.reset()
    loginMock.mockResolvedValueOnce(makeLoginVO())
    await auth.login({ username: 'zhangsan', password: 'pwd' } as LoginDTO)
    expect(auth.hasUserSideAccess).toBe(true)
  })

  it('displayName：没昵称时回退用户名', async () => {
    loginMock.mockResolvedValueOnce(makeLoginVO(makeUser({ nickname: null })))
    const auth = useAuthStore()
    await auth.login({ username: 'zhangsan', password: 'pwd' } as LoginDTO)

    expect(auth.displayName).toBe('zhangsan')
  })

  it('fetchMe：拉取当前用户并置 loaded；normal 模式不传跳过参数', async () => {
    meMock.mockResolvedValue(makeUser())
    const auth = useAuthStore()
    expect(auth.loaded).toBe(false)

    await auth.fetchMe()

    expect(meMock).toHaveBeenCalledWith(undefined)
    expect(auth.loaded).toBe(true)
    expect(auth.user?.username).toBe('zhangsan')
  })

  it('fetchMe(silent)：静默探测带 skipSessionExpired，不触发全局踢出', async () => {
    meMock.mockResolvedValue(makeUser())
    const auth = useAuthStore()

    await auth.fetchMe(true)

    expect(meMock).toHaveBeenCalledWith({ skipSessionExpired: true })
  })

  it('logout：带本地 refreshToken 调后端撤销，成功与否都清本地状态', async () => {
    tokenStore.save({ accessToken: 'a', refreshToken: 'r', expiresIn: 1800 })
    logoutMock.mockRejectedValue(new Error('network down'))
    const auth = useAuthStore()
    auth.user = makeUser()
    auth.loaded = true

    await expect(auth.logout()).resolves.toBeUndefined()

    expect(logoutMock).toHaveBeenCalledWith('r')
    expect(tokenStore.getAccess()).toBeNull()
    expect(auth.user).toBeNull()
    expect(auth.loaded).toBe(false)
    expect(auth.isLoggedIn).toBe(false)
  })

  it('logout：本地没有 refreshToken 时不打接口，只清状态', async () => {
    const auth = useAuthStore()
    auth.user = makeUser()

    await auth.logout()

    expect(logoutMock).not.toHaveBeenCalled()
    expect(auth.user).toBeNull()
  })
})
