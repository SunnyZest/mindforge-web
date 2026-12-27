import { describe, expect, it } from 'vitest'

import { createTokenStore } from './auth'

describe('createTokenStore', () => {
  it('save 后能按前缀读回 access / refresh', () => {
    const store = createTokenStore('mf_user_')
    store.save({ accessToken: 'a1', refreshToken: 'r1', expiresIn: 1800 })

    expect(store.getAccess()).toBe('a1')
    expect(store.getRefresh()).toBe('r1')
    expect(localStorage.getItem('mf_user_access_token')).toBe('a1')
    expect(localStorage.getItem('mf_user_refresh_token')).toBe('r1')
  })

  it('两个端的 store 前缀隔离：管理端登录不会覆盖用户端 token', () => {
    const user = createTokenStore('mf_user_')
    const admin = createTokenStore('mf_admin_')

    user.save({ accessToken: 'u-access', refreshToken: 'u-refresh', expiresIn: 1800 })
    admin.save({ accessToken: 'a-access', refreshToken: 'a-refresh', expiresIn: 1800 })

    expect(user.getAccess()).toBe('u-access')
    expect(admin.getAccess()).toBe('a-access')

    admin.clear()
    expect(admin.getAccess()).toBeNull()
    expect(user.getAccess()).toBe('u-access')
  })

  it('clear 只删自己的 key', () => {
    const store = createTokenStore('mf_user_')
    localStorage.setItem('unrelated', 'keep-me')
    store.save({ accessToken: 'a1', refreshToken: 'r1', expiresIn: 1800 })

    store.clear()

    expect(store.getAccess()).toBeNull()
    expect(store.getRefresh()).toBeNull()
    expect(localStorage.getItem('unrelated')).toBe('keep-me')
  })
})
