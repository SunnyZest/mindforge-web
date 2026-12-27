import type { UserInfoVO } from '@mindforge/shared'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }))

vi.mock('vue-router', () => ({ useRouter: () => ({ push: pushMock }) }))

import { useAuthStore } from '@/stores/auth'

import { useLandingActions } from './useLandingActions'

function makeUser(): UserInfoVO {
  return {
    id: '1001',
    username: 'zhangsan',
    nickname: '张三',
    avatarUrl: null,
    roles: ['USER'],
    permissions: ['app:resume:read'],
  }
}

describe('useLandingActions（落地页 CTA 路由）', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    document.body.innerHTML = ''
  })

  it('未登录：开始 → 注册页；登录 → 登录页；去工作台 → workspace', () => {
    const actions = useLandingActions()

    expect(actions.isLoggedIn.value).toBe(false)

    actions.start()
    expect(pushMock).toHaveBeenLastCalledWith({ name: 'register' })

    actions.login()
    expect(pushMock).toHaveBeenLastCalledWith({ name: 'login' })

    actions.goWorkspace()
    expect(pushMock).toHaveBeenLastCalledWith({ name: 'workspace' })
  })

  it('已登录：开始直接进工作台', () => {
    useAuthStore().user = makeUser()
    const actions = useLandingActions()

    expect(actions.isLoggedIn.value).toBe(true)
    actions.start()
    expect(pushMock).toHaveBeenLastCalledWith({ name: 'workspace' })
  })

  it('goPublic：未登录跳登录页并带 redirect；登录后直接去目标路径', () => {
    const actions = useLandingActions()

    actions.goPublic('/knowledge')
    expect(pushMock).toHaveBeenLastCalledWith({
      name: 'login',
      query: { redirect: '/knowledge' },
    })

    useAuthStore().user = makeUser()
    actions.goPublic('/knowledge')
    expect(pushMock).toHaveBeenLastCalledWith('/knowledge')
  })

  it('scrollTo：平滑滚动到锚点；锚点不存在时静默忽略', () => {
    const actions = useLandingActions()
    const section = document.createElement('section')
    section.id = 'pricing'
    section.scrollIntoView = vi.fn()
    document.body.appendChild(section)

    actions.scrollTo('pricing')
    expect(section.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' })

    expect(() => actions.scrollTo('not-exist')).not.toThrow()
  })
})
