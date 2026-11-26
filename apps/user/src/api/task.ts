import { BizError } from '@mindforge/shared'

import { http, tokenStore } from './index'

/**
 * 全局异步慢任务中心。
 *
 * 映射后端 `AsyncTaskController`（`/app/tasks`）：
 * 提交任务拿 taskId，再用 SSE 订阅真实阶段事件（PREPARING / OPTIMIZING / COMPLETED）。
 * 与 `/app/ai-tasks`（前端本地任务缓存）不同，这里的阶段与进度由后端真实推送。
 */
export type AsyncTaskStatus = 'PENDING' | 'RUNNING' | 'SUCCESS' | 'FAILED'

export type AsyncTaskType =
  | 'RESUME_OPTIMIZE'
  | 'JOB_MATCH'
  | 'INTERVIEW_GENERATE'
  | 'INTERVIEW_REPORT'

export interface AsyncTaskSubmitDTO {
  taskType: AsyncTaskType
  bizId: string
  params?: Record<string, unknown>
}

export interface AsyncTaskSubmitResult {
  taskId: string
  status: AsyncTaskStatus
  /** 后端给的预计耗时（秒） */
  estimatedSeconds: number
}

export interface AsyncTaskEvent {
  taskId: string
  status: AsyncTaskStatus
  stage?: string | null
  progress?: number | null
  log?: string | null
  result?: unknown
  errorMsg?: string | null
}

export interface AsyncTaskStatusVO {
  taskId: string
  taskType: string
  bizId: string
  status: AsyncTaskStatus
  progress: number
  currentStage: string
  result?: unknown
  errorMsg?: string | null
  createdAt?: string
  updatedAt?: string
}

export interface AsyncTaskActiveVO {
  taskId: string
  taskType: string
  bizId: string
  status: AsyncTaskStatus
  progress: number
  currentStage: string
  createdAt?: string
  updatedAt?: string
}

export const taskApi = {
  /** 异步提交慢任务，立即返回 taskId */
  submit: (dto: AsyncTaskSubmitDTO) =>
    http.post<AsyncTaskSubmitResult>('/app/tasks/submit', dto),

  /** 查询任务状态（终态时带完整业务结果） */
  status: (taskId: string) =>
    http.get<AsyncTaskStatusVO>(`/app/tasks/${taskId}/status`),

  /** 查询当前用户某业务的活跃任务（用于刷新/换页后恢复进度） */
  active: (taskType: AsyncTaskType, bizId: string) =>
    http.get<AsyncTaskActiveVO | null>('/app/tasks/active', { params: { taskType, bizId } }),
}

/**
 * 订阅任务 SSE 事件流。
 *
 * 后端事件名固定为 `task_event`（见 AsyncTaskBroadcaster）。
 * 和聊天流一样不用 EventSource —— 它不能带 Authorization 头。
 */
export async function streamTask(
  taskId: string,
  handlers: {
    onEvent?: (e: AsyncTaskEvent) => void
  },
  signal?: AbortSignal,
): Promise<void> {
  try {
    await http.refreshToken()
  } catch {
    // 刷新失败就继续用旧 token 试一次
  }

  const apiBase = import.meta.env.VITE_API_BASE_URL || '/api'
  const url = `${apiBase}/app/tasks/${taskId}/stream`

  const doFetch = () =>
    fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'text/event-stream',
        Authorization: `Bearer ${tokenStore.getAccess() ?? ''}`,
      },
      signal,
    })

  let res = await doFetch()
  if (res.status === 401) {
    await http.refreshToken()
    res = await doFetch()
  }

  if (!res.ok || !res.body) {
    const body = (await res.json().catch(() => null)) as { code?: number; message?: string } | null
    throw new BizError(body?.code ?? res.status, body?.message || `连接失败（HTTP ${res.status}）`)
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  function handleFrame(frame: string): void {
    let event = ''
    let data = ''
    for (const line of frame.split('\n')) {
      if (line.startsWith('event:')) event = line.slice(6).trim()
      else if (line.startsWith('data:')) {
        const chunk = line.slice(5).replace(/^ /, '')
        data = data ? data + '\n' + chunk : chunk
      }
    }
    if (!data) return
    // 后端指定了 task_event；同时兼容默认 message 事件
    if (event && event !== 'task_event' && event !== 'message') return

    try {
      handlers.onEvent?.(JSON.parse(data) as AsyncTaskEvent)
    } catch {
      // 单帧解析失败不中断整条流
    }
  }

  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })

      let idx: number
      while ((idx = buffer.search(/\r?\n\r?\n/)) >= 0) {
        const frame = buffer.slice(0, idx)
        buffer = buffer.slice(idx + buffer.match(/\r?\n\r?\n/)![0].length)
        if (frame.trim()) handleFrame(frame)
      }
    }
    if (buffer.trim()) handleFrame(buffer)
  } finally {
    reader.cancel().catch(() => {})
  }
}
