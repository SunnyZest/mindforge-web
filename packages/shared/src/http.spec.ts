import axios, {
  AxiosError,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'
import { describe, expect, it, vi } from 'vitest'

import { createTokenStore, type TokenStore } from './auth'
import { BizError, createHttp, HttpError } from './http'

/**
 * http 客户端的回归用例。
 *
 * 重点守三件线上出过/最容易出的事：
 *   1. 401 刷新必须「单飞」—— 并发多个 401 只打一次刷新（后端 refreshToken 轮换 + 重放检测，
 *      刷新两次会把整条会话打成重放直接踢下线）；
 *   2. 登录 / 换确认凭据这类接口带 skipRefresh —— 密码错返回的也是 401，不能被当成会话过期；
 *   3. 刷新失败要清 token + 触发 onSessionExpired，但 skipSessionExpired 的静默探测不能踢人。
 */

type Handler = (config: InternalAxiosRequestConfig) => AxiosResponse | Promise<AxiosResponse>

function envelope(data: unknown, code = 0, message = 'ok', traceId?: string) {
  return { code, message, data, ...(traceId ? { traceId } : {}) }
}

function ok(config: InternalAxiosRequestConfig, data: unknown): AxiosResponse {
  return { data: envelope(data), status: 200, statusText: 'OK', headers: {}, config }
}

function fail(config: InternalAxiosRequestConfig, status: number, data: unknown): AxiosError {
  return new AxiosError(`Request failed with status code ${status}`, 'ERR_BAD_REQUEST', config, null, {
    data,
    status,
    statusText: 'ERROR',
    headers: {},
    config,
  })
}

function refreshResponse(accessToken = 'new-access', refreshToken = 'new-refresh'): AxiosResponse {
  return {
    data: envelope({ accessToken, refreshToken, expiresIn: 1800 }),
    status: 200,
    statusText: 'OK',
    headers: {},
    config: {} as InternalAxiosRequestConfig,
  }
}

const TOKENS = { accessToken: 'old-access', refreshToken: 'old-refresh', expiresIn: 1800 }

function setup(handler: Handler) {
  const tokenStore: TokenStore = createTokenStore('mf_user_')
  const onSessionExpired = vi.fn()
  const http = createHttp({
    baseURL: '/api',
    refreshPath: '/app/auth/refresh',
    tokenStore,
    onSessionExpired,
  })
  http.raw.defaults.adapter = async (config) => handler(config as InternalAxiosRequestConfig)
  return { http, tokenStore, onSessionExpired }
}

function authHeader(config: InternalAxiosRequestConfig): string {
  return String(config.headers.get('Authorization') ?? '')
}

describe('createHttp', () => {
  it('成功时拆信封返回 data，并自动带上 Authorization', async () => {
    const seen: string[] = []
    const { http, tokenStore } = setup((config) => {
      seen.push(authHeader(config))
      return ok(config, { id: 42 })
    })
    tokenStore.save(TOKENS)

    const data = await http.get<{ id: number }>('/app/thing')

    expect(data).toEqual({ id: 42 })
    expect(seen).toEqual(['Bearer old-access'])
  })

  it('业务码非 0 时抛 BizError，保留 code / message / traceId', async () => {
    const { http } = setup((config) => ({
      data: envelope(null, 50001, '系统繁忙', 'trace-1'),
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    }))

    const err = await http.get('/app/thing').catch((e: unknown) => e)

    expect(err).toBeInstanceOf(BizError)
    expect(err).toMatchObject({ code: 50001, message: '系统繁忙', traceId: 'trace-1' })
  })

  it('401 单飞刷新：两个并发 401 只打一次刷新，都用新 token 重放并返回数据', async () => {
    let releaseRefresh!: (value: AxiosResponse) => void
    const pendingRefresh = new Promise<AxiosResponse>((resolve) => {
      releaseRefresh = resolve
    })
    const postSpy = vi.spyOn(axios, 'post').mockReturnValue(pendingRefresh)

    const seen: string[] = []
    const { http, tokenStore, onSessionExpired } = setup((config) => {
      const auth = authHeader(config)
      seen.push(auth)
      if (auth === 'Bearer old-access') {
        return Promise.reject(fail(config, 401, envelope(null, 40101, '登录已过期')))
      }
      return ok(config, 'secret')
    })
    tokenStore.save(TOKENS)

    const first = http.get<string>('/app/secret')
    const second = http.get<string>('/app/secret')
    await vi.waitFor(() => expect(postSpy).toHaveBeenCalledTimes(1))
    releaseRefresh(refreshResponse())

    await expect(Promise.all([first, second])).resolves.toEqual(['secret', 'secret'])
    expect(postSpy).toHaveBeenCalledTimes(1)
    expect(postSpy).toHaveBeenCalledWith('/api/app/auth/refresh', { refreshToken: 'old-refresh' })
    // 原始两次请求 + 两次重放，重放必须带上新 token
    expect(seen.filter((h) => h === 'Bearer new-access')).toHaveLength(2)
    expect(tokenStore.getAccess()).toBe('new-access')
    expect(tokenStore.getRefresh()).toBe('new-refresh')
    expect(onSessionExpired).not.toHaveBeenCalled()
  })

  it('401 且 skipRefresh（登录接口）：不刷新、不清 token，抛后端业务错误', async () => {
    const postSpy = vi.spyOn(axios, 'post').mockResolvedValue(refreshResponse())
    const { http, tokenStore, onSessionExpired } = setup((config) =>
      Promise.reject(fail(config, 401, envelope(null, 40101, '用户名或密码错误'))),
    )
    tokenStore.save(TOKENS)

    const err = await http
      .post('/app/auth/login', { username: 'zhangsan' }, { skipRefresh: true })
      .catch((e: unknown) => e)

    expect(err).toBeInstanceOf(BizError)
    expect(err).toMatchObject({ code: 40101, message: '用户名或密码错误' })
    expect(postSpy).not.toHaveBeenCalled()
    expect(tokenStore.getAccess()).toBe('old-access')
    expect(onSessionExpired).not.toHaveBeenCalled()
  })

  it('刷新接口返回业务错误：清 token、触发 onSessionExpired、不再重放', async () => {
    const postSpy = vi.spyOn(axios, 'post').mockResolvedValue({
      data: envelope(null, 40102, 'refreshToken 已失效'),
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {},
    } as AxiosResponse)
    let calls = 0
    const { http, tokenStore, onSessionExpired } = setup((config) => {
      calls += 1
      return Promise.reject(fail(config, 401, envelope(null, 40101, '登录已过期')))
    })
    tokenStore.save(TOKENS)

    const err = await http.get('/app/secret').catch((e: unknown) => e)

    expect(err).toBeInstanceOf(BizError)
    expect(err).toMatchObject({ code: 40102, message: 'refreshToken 已失效' })
    expect(postSpy).toHaveBeenCalledTimes(1)
    expect(calls).toBe(1)
    expect(tokenStore.getAccess()).toBeNull()
    expect(tokenStore.getRefresh()).toBeNull()
    expect(onSessionExpired).toHaveBeenCalledTimes(1)
  })

  it('刷新失败但 skipSessionExpired（公开页静默探测）：清 token 但不踢登录页', async () => {
    vi.spyOn(axios, 'post').mockRejectedValue(new AxiosError('refresh failed', 'ERR_NETWORK'))
    const { http, tokenStore, onSessionExpired } = setup((config) =>
      Promise.reject(fail(config, 401, envelope(null, 40101, '登录已过期'))),
    )
    tokenStore.save(TOKENS)

    await expect(http.get('/app/auth/me', { skipSessionExpired: true })).rejects.toThrow()

    expect(tokenStore.getAccess()).toBeNull()
    expect(onSessionExpired).not.toHaveBeenCalled()
  })

  it('本地没有 refreshToken 时遇 401：直接判过期，不调用刷新接口', async () => {
    const postSpy = vi.spyOn(axios, 'post').mockResolvedValue(refreshResponse())
    const { http, tokenStore, onSessionExpired } = setup((config) =>
      Promise.reject(fail(config, 401, envelope(null, 40101, '登录已过期'))),
    )

    const err = await http.get('/app/secret').catch((e: unknown) => e)

    expect(err).toBeInstanceOf(BizError)
    expect(err).toMatchObject({ code: 40101, message: '登录已过期，请重新登录' })
    expect(postSpy).not.toHaveBeenCalled()
    expect(onSessionExpired).toHaveBeenCalledTimes(1)
    expect(tokenStore.getAccess()).toBeNull()
  })

  it('刷新后重放仍然 401：不再二次刷新（防无限循环），最终抛业务错误', async () => {
    const postSpy = vi.spyOn(axios, 'post').mockResolvedValue(refreshResponse())
    let calls = 0
    const { http, tokenStore } = setup((config) => {
      calls += 1
      return Promise.reject(fail(config, 401, envelope(null, 40101, '登录已过期')))
    })
    tokenStore.save(TOKENS)

    const err = await http.get('/app/secret').catch((e: unknown) => e)

    expect(err).toBeInstanceOf(BizError)
    expect(postSpy).toHaveBeenCalledTimes(1)
    expect(calls).toBe(2)
  })

  it('主动 refreshToken() 同样走单飞：并发调用只发一次刷新请求', async () => {
    let release!: (value: AxiosResponse) => void
    const pending = new Promise<AxiosResponse>((resolve) => {
      release = resolve
    })
    const postSpy = vi.spyOn(axios, 'post').mockReturnValue(pending)
    const { http, tokenStore } = setup((config) => ok(config, null))
    tokenStore.save(TOKENS)

    const p1 = http.refreshToken()
    const p2 = http.refreshToken()
    await vi.waitFor(() => expect(postSpy).toHaveBeenCalledTimes(1))
    release(refreshResponse('brand-new'))

    await expect(Promise.all([p1, p2])).resolves.toEqual(['brand-new', 'brand-new'])
    expect(postSpy).toHaveBeenCalledTimes(1)
    expect(tokenStore.getAccess()).toBe('brand-new')
  })

  it('连不上后端（无响应）：HttpError(0)，提示网络异常', async () => {
    const { http } = setup((config) =>
      Promise.reject(new AxiosError('Network Error', 'ERR_NETWORK', config)),
    )

    const err = await http.get('/app/thing').catch((e: unknown) => e)

    expect(err).toBeInstanceOf(HttpError)
    expect(err).toMatchObject({ status: 0, message: '网络异常：请确认后端已启动' })
  })

  it('HTTP 403 且响应体是信封：抛 BizError 保留后端的话', async () => {
    const { http } = setup((config) =>
      Promise.reject(fail(config, 403, envelope(null, 40301, '无权限执行该操作'))),
    )

    const err = await http.get('/app/thing').catch((e: unknown) => e)

    expect(err).toBeInstanceOf(BizError)
    expect(err).toMatchObject({ code: 40301, message: '无权限执行该操作' })
  })

  it('HTTP 502 且响应体是网关 HTML：退化为 HttpError(502)', async () => {
    const { http } = setup((config) =>
      Promise.reject(fail(config, 502, '<html><body>Bad Gateway</body></html>')),
    )

    const err = await http.get('/app/thing').catch((e: unknown) => e)

    expect(err).toBeInstanceOf(HttpError)
    expect(err).toMatchObject({ status: 502 })
  })

  it('二进制接口（PDF 导出）出错：从 Blob 错误体里解析出 BizError', async () => {
    const body = new Blob([JSON.stringify(envelope(null, 40001, '简历尚未解析完成'))], {
      type: 'application/json',
    })
    const { http } = setup((config) =>
      Promise.reject(fail(config, 400, body)),
    )

    const err = await http
      .get('/app/resumes/1/export', { responseType: 'blob' })
      .catch((e: unknown) => e)

    expect(err).toBeInstanceOf(BizError)
    expect(err).toMatchObject({ code: 40001, message: '简历尚未解析完成' })
  })

  it('二进制接口出错但错误体不是信封：退化为 HttpError(原状态码)', async () => {
    const body = new Blob(['<html>oops</html>'], { type: 'text/html' })
    const { http } = setup((config) => Promise.reject(fail(config, 500, body)))

    const err = await http
      .get('/app/resumes/1/export', { responseType: 'blob' })
      .catch((e: unknown) => e)

    expect(err).toBeInstanceOf(HttpError)
    expect(err).toMatchObject({ status: 500 })
  })
})
