import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { refreshMock, getAccessMock } = vi.hoisted(() => ({
  refreshMock: vi.fn(),
  getAccessMock: vi.fn(() => 'tok-1'),
}))

vi.mock('@/api', () => ({
  http: { refreshToken: refreshMock },
  tokenStore: { getAccess: getAccessMock },
}))

import { BizError } from '@mindforge/shared'

import { streamChat, type ChatStreamHandlers } from './chat.api'

/**
 * 流式对话（SSE）的回归用例。
 *
 * 这段代码绕开了 axios 拦截器（要 POST + 自定义 Authorization，只能用 fetch 读流），
 * 所以「开流前先续 token」「401 重试一次」「未收到 done 视为中断」「多行 data / CRLF 兼容」
 * 都得靠这里钉住 —— 它们坏掉时界面上的表现是「回答偶尔缺一截」，极难人工复现。
 */

const encoder = new TextEncoder()

/** 用最小的 reader 模拟响应体，避免依赖测试环境是否暴露 ReadableStream / Response */
function sseResponse(frames: string[], status = 200): Response {
  const chunks = frames.map((f) => encoder.encode(f))
  let index = 0
  const reader = {
    read: async () =>
      index < chunks.length
        ? { done: false as const, value: chunks[index++] }
        : { done: true as const, value: undefined },
    cancel: async () => undefined,
  }
  return {
    ok: status >= 200 && status < 300,
    status,
    body: { getReader: () => reader },
  } as unknown as Response
}

function errorResponse(status: number, payload: unknown): Response {
  return {
    ok: false,
    status,
    body: null,
    json: async () => payload,
  } as unknown as Response
}

function collectHandlers(): { handlers: ChatStreamHandlers; calls: string[] } {
  const calls: string[] = []
  const handlers: ChatStreamHandlers = {
    onToolCall: (e) => calls.push(`tool_call:${e.toolName}`),
    onToolResult: (e) => calls.push(`tool_result:${e.toolName}:${String(e.success)}`),
    onSources: (e) => calls.push(`sources:${e.sources.length}:${String(e.hasContext)}`),
    onDelta: (e) => calls.push(`delta:${e.text}`),
    onDone: (e) => calls.push(`done:${e.messageId}:${e.answer}`),
    onError: (e) => calls.push(`error:${e.code}:${e.message}`),
  }
  return { handlers, calls }
}

describe('streamChat（SSE 流式对话）', () => {
  let fetchMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    refreshMock.mockResolvedValue('tok-new')
    getAccessMock.mockReturnValue('tok-1')
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    localStorage.clear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('开流前先续 token，按协议把六类事件回调给上层', async () => {
    const { handlers, calls } = collectHandlers()
    fetchMock.mockResolvedValue(
      sseResponse([
        'event: tool_call\ndata: {"callId":"c1","toolName":"list_jobs","displayName":"查职位","toolType":"BUILTIN","arguments":{},"step":1}\n\n',
        'event: tool_result\ndata: {"callId":"c1","toolName":"list_jobs","displayName":"查职位","success":true,"durationMs":25,"summary":"3 条","step":1}\n\n',
        'event: sources\ndata: {"sources":[],"hasContext":true,"contextTruncated":false}\n\n',
        'event: delta\ndata: {"text":"你"}\n\n',
        'event: delta\ndata: {"text":"好"}\n\n',
        'event: done\ndata: {"messageId":"m1","answer":"你好","hasAnswer":true}\n\n',
      ]),
    )

    await streamChat(
      'conv-1',
      { message: '我的简历怎么样', enableAgent: true, enableThinking: false, promptId: 'p1' },
      handlers,
    )

    expect(refreshMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/api/app/conversations/conv-1/messages/stream')
    expect(init.method).toBe('POST')
    expect((init.headers as Record<string, string>).Accept).toBe('text/event-stream')
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tok-1')
    expect(JSON.parse(String(init.body))).toEqual({
      message: '我的简历怎么样',
      enableAgent: true,
      enableThinking: false,
      promptId: 'p1',
    })
    expect(calls).toEqual([
      'tool_call:list_jobs',
      'tool_result:list_jobs:true',
      'sources:0:true',
      'delta:你',
      'delta:好',
      'done:m1:你好',
    ])
  })

  it('兼容 CRLF 帧分隔、跨 chunk 的半帧与多行 data', async () => {
    const { handlers, calls } = collectHandlers()
    const full =
      'event: delta\r\ndata: {"text":\r\ndata: "A"}\r\n\r\n' +
      'event: done\r\ndata: {"messageId":"m1","answer":"A","hasAnswer":true}\r\n\r\n'
    // 故意从 JSON 中间切断，验证 decoder + buffer 能拼回来
    const cut = full.indexOf('"A"')
    fetchMock.mockResolvedValue(sseResponse([full.slice(0, cut), full.slice(cut)]))

    await streamChat('conv-1', { message: 'hi' }, handlers)

    expect(calls).toEqual(['delta:A', 'done:m1:A'])
  })

  it('初始续 token 失败不阻塞发送（继续用旧 token 试一次）', async () => {
    refreshMock.mockRejectedValueOnce(new Error('refresh endpoint 502'))
    const { handlers, calls } = collectHandlers()
    fetchMock.mockResolvedValue(
      sseResponse(['event: done\ndata: {"messageId":"m1","answer":"ok","hasAnswer":true}\n\n']),
    )

    await streamChat('conv-1', { message: 'hi' }, handlers)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(calls).toEqual(['done:m1:ok'])
  })

  it('fetch 返回 401 时强制刷新一次并重试，成功则正常回调', async () => {
    const { handlers, calls } = collectHandlers()
    fetchMock
      .mockResolvedValueOnce(errorResponse(401, { code: 40101, message: '登录已过期' }))
      .mockResolvedValueOnce(
        sseResponse(['event: done\ndata: {"messageId":"m2","answer":"重试成功","hasAnswer":true}\n\n']),
      )

    await streamChat('conv-1', { message: 'hi' }, handlers)

    expect(refreshMock).toHaveBeenCalledTimes(2)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(calls).toEqual(['done:m2:重试成功'])
  })

  it('401 重试后仍失败：抛 BizError 带回后端错误码', async () => {
    const { handlers } = collectHandlers()
    fetchMock.mockResolvedValue(errorResponse(401, { code: 40101, message: '登录已过期' }))

    const err = await streamChat('conv-1', { message: 'hi' }, handlers).catch((e: unknown) => e)

    expect(err).toBeInstanceOf(BizError)
    expect(err).toMatchObject({ code: 40101, message: '登录已过期' })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('非 2xx 且响应体不是 JSON：退化为连接失败（HTTP 状态码）', async () => {
    const { handlers } = collectHandlers()
    fetchMock.mockResolvedValue({
      ok: false,
      status: 502,
      body: null,
      json: async () => {
        throw new Error('not json')
      },
    } as unknown as Response)

    const err = await streamChat('conv-1', { message: 'hi' }, handlers).catch((e: unknown) => e)

    expect(err).toBeInstanceOf(BizError)
    expect(err).toMatchObject({ code: 502, message: '连接失败（HTTP 502）' })
  })

  it('流结束但没收到 done：必须报「意外中断」，不能把残缺回答当成完整', async () => {
    const { handlers, calls } = collectHandlers()
    fetchMock.mockResolvedValue(sseResponse(['event: delta\ndata: {"text":"半截"}\n\n']))

    await streamChat('conv-1', { message: 'hi' }, handlers)

    expect(calls).toEqual(['delta:半截', 'error:50001:流式连接意外中断，回答未完成'])
  })

  it('收到 error 事件后视为已报错，不再补发中断提示', async () => {
    const { handlers, calls } = collectHandlers()
    fetchMock.mockResolvedValue(
      sseResponse([
        'event: delta\ndata: {"text":"半截"}\n\n',
        'event: error\ndata: {"code":50002,"message":"模型超时","traceId":"t-9"}\n\n',
      ]),
    )

    await streamChat('conv-1', { message: 'hi' }, handlers)

    expect(calls).toEqual(['delta:半截', 'error:50002:模型超时'])
  })

  it('用户主动中止（signal.aborted）不报「意外中断」', async () => {
    const { handlers, calls } = collectHandlers()
    const controller = new AbortController()
    controller.abort()
    fetchMock.mockResolvedValue(sseResponse(['event: delta\ndata: {"text":"半截"}\n\n']))

    await streamChat('conv-1', { message: 'hi' }, handlers, controller.signal)

    expect(calls).toEqual(['delta:半截'])
  })
})
