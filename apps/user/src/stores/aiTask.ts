import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { RouteLocationRaw } from 'vue-router'

import { aiTaskApi } from '@/api/aiTask'

export type AiTaskStatus = 'pending' | 'running' | 'success' | 'failed'

export interface AiTaskItem<T = unknown> {
  id: string
  key: string
  title: string
  category?: 'resume' | 'match' | 'interview' | 'parse' | string
  status: AiTaskStatus
  startTime: number
  endTime?: number
  elapsed: number
  targetRoute?: RouteLocationRaw | string
  result?: T
  error?: string
  notified?: boolean
}

export interface StartTaskOptions<T> {
  key: string
  title: string
  targetRoute?: RouteLocationRaw | string
  category?: string
  runner: () => Promise<T>
}

const STORAGE_PREFIX = 'mf_task_cache_'

function saveToSession<T>(key: string, data: T): void {
  try {
    sessionStorage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(data))
  } catch { /* 忽略 sessionStorage 满 */ }
}

function loadFromSession<T>(key: string): T | undefined {
  try {
    const raw = sessionStorage.getItem(`${STORAGE_PREFIX}${key}`)
    return raw ? JSON.parse(raw) : undefined
  } catch {
    return undefined
  }
}

export const useAiTaskStore = defineStore('aiTask', () => {
  const tasks = ref<Record<string, AiTaskItem>>({})
  const activeNotification = ref<AiTaskItem | null>(null)
  const runningPromises = new Map<string, Promise<unknown>>()
  const timers = new Map<string, ReturnType<typeof setInterval>>()
  let pollInterval: ReturnType<typeof setInterval> | null = null

  const runningTasks = computed(() => Object.values(tasks.value).filter((t) => t.status === 'running'))
  const hasRunningTasks = computed(() => runningTasks.value.length > 0)
  const maxRunningElapsed = computed(() =>
    runningTasks.value.length ? Math.max(...runningTasks.value.map((t) => t.elapsed)) : 0,
  )

  const recentTasks = computed(() =>
    Object.values(tasks.value).sort((a, b) => b.startTime - a.startTime).slice(0, 10),
  )

  const recentCompletedTasks = computed(() =>
    Object.values(tasks.value)
      .filter((t) => t.status === 'success' || t.status === 'failed')
      .sort((a, b) => (b.endTime ?? 0) - (a.endTime ?? 0))
      .slice(0, 5),
  )

  function stopTimer(key: string): void {
    if (timers.has(key)) {
      clearInterval(timers.get(key)!)
      timers.delete(key)
    }
  }

  function syncPolling(): void {
    const hasUnmanaged = Object.values(tasks.value).some(
      (t) => t.status === 'running' && !runningPromises.has(t.key),
    )
    if (hasUnmanaged && !pollInterval) {
      pollInterval = setInterval(() => { void fetchActiveTasks() }, 3000)
    } else if (!hasUnmanaged && pollInterval) {
      clearInterval(pollInterval)
      pollInterval = null
    }
  }

  function startElapsedTimer(key: string, startTime: number): void {
    if (timers.has(key)) return
    const timer = setInterval(() => {
      const current = tasks.value[key]
      if (current && current.status === 'running') {
        current.elapsed = Math.max(current.elapsed + 1, Math.floor((Date.now() - startTime) / 1000))
        if (current.elapsed > 900) {
          current.status = 'failed'
          current.error = '任务耗时过长，已自动终止，请重试'
          stopTimer(key)
          syncPolling()
        }
      } else {
        stopTimer(key)
      }
    }, 1000)
    timers.set(key, timer)
  }

  /** 拉取服务端持久化的活跃及近期慢任务（支持跨端状态恢复与自动轮询） */
  async function fetchActiveTasks(): Promise<void> {
    try {
      const remoteList = await aiTaskApi.getActiveTasks()
      for (const r of remoteList) {
        let parsedResult: unknown = r.result
        if (parsedResult === undefined && r.resultJson) {
          try {
            parsedResult = JSON.parse(r.resultJson)
          } catch {
            parsedResult = r.resultJson
          }
        }
        if (parsedResult !== undefined && parsedResult !== null) {
          saveToSession(r.taskKey, parsedResult)
        }

        const remoteStatus = r.status.toLowerCase() as AiTaskStatus
        const existing = tasks.value[r.taskKey]
        const startTime = r.createdAt ? new Date(r.createdAt).getTime() : Date.now()
        const endTime = r.finishedAt ? new Date(r.finishedAt).getTime() : undefined

        if (existing) {
          if (existing.status === 'running' && remoteStatus !== 'running') {
            existing.status = remoteStatus
            existing.elapsed = r.elapsedSeconds || existing.elapsed
            existing.endTime = endTime || Date.now()
            if (parsedResult !== undefined) existing.result = parsedResult
            if (r.errorMessage) existing.error = r.errorMessage
            stopTimer(r.taskKey)
          }
        } else {
          tasks.value[r.taskKey] = {
            id: r.id,
            key: r.taskKey,
            title: r.title,
            category: r.taskType,
            status: remoteStatus,
            startTime,
            endTime,
            elapsed: r.elapsedSeconds || Math.max(0, Math.floor((Date.now() - startTime) / 1000)),
            targetRoute: r.targetRoute || undefined,
            result: parsedResult,
            error: r.errorMessage || undefined,
            notified: true,
          }
        }

        if (remoteStatus === 'running' && !runningPromises.has(r.taskKey)) {
          startElapsedTimer(r.taskKey, startTime)
        }
      }
      syncPolling()
    } catch { /* 网络离线时不阻断本地 UI */ }
  }

  function getTask<T = unknown>(key: string): AiTaskItem<T> | undefined {
    if (tasks.value[key]) return tasks.value[key] as AiTaskItem<T>
    const cached = loadFromSession<T>(key)
    if (cached !== undefined) {
      const restored: AiTaskItem<T> = {
        id: key,
        key,
        title: '已缓存的 AI 分析',
        status: 'success',
        startTime: Date.now(),
        endTime: Date.now(),
        elapsed: 0,
        result: cached,
        notified: true,
      }
      tasks.value[key] = restored as AiTaskItem<unknown>
      return restored
    }
    return undefined
  }

  async function startTask<T>(options: StartTaskOptions<T>): Promise<T> {
    const { key, title, targetRoute, category, runner } = options
    if (tasks.value[key]?.status === 'running' && runningPromises.has(key)) {
      return runningPromises.get(key) as Promise<T>
    }

    stopTimer(key)
    const task: AiTaskItem<T> = {
      id: key,
      key,
      title,
      category,
      status: 'running',
      startTime: Date.now(),
      elapsed: 0,
      targetRoute,
      notified: false,
    }
    tasks.value[key] = task as AiTaskItem<unknown>
    startElapsedTimer(key, task.startTime)

    void aiTaskApi.createTask({
      taskKey: key,
      taskType: category || 'general',
      title,
      targetRoute: typeof targetRoute === 'string' ? targetRoute : undefined,
    }).then((res) => { if (res?.id) task.id = res.id }).catch(() => {})

    const promise = (async () => {
      // 必须通过 tasks.value[key] 这个响应式代理改状态：直接改上面的 task
      // 是原始对象，Vue 收不到通知，任务完成后页面仍会停在「进行中」
      // （典型表现：思考流一直挡住答题面板 / 按钮永远显示「分析中」）。
      const live = (tasks.value[key] ?? task) as AiTaskItem<T>
      try {
        const result = await runner()
        live.status = 'success'
        live.endTime = Date.now()
        live.result = result
        live.notified = false
        activeNotification.value = live as AiTaskItem<unknown>
        saveToSession(key, result)

        if (live.id) {
          void aiTaskApi.updateTask(live.id, {
            status: 'SUCCESS',
            elapsedSeconds: live.elapsed,
            resultJson: typeof result === 'object' ? JSON.stringify(result) : String(result),
          }).catch(() => {})
        }
        return result
      } catch (err: unknown) {
        live.status = 'failed'
        live.endTime = Date.now()
        const errMsg = err instanceof Error ? err.message : String(err)
        live.error = errMsg
        live.notified = false
        activeNotification.value = live as AiTaskItem<unknown>

        if (live.id) {
          void aiTaskApi.updateTask(live.id, {
            status: 'FAILED',
            elapsedSeconds: live.elapsed,
            errorMessage: errMsg,
          }).catch(() => {})
        }
        throw err
      } finally {
        stopTimer(key)
        runningPromises.delete(key)
        syncPolling()
      }
    })()

    runningPromises.set(key, promise)
    return promise
  }

  function dismissNotification(): void {
    if (activeNotification.value) {
      activeNotification.value.notified = true
      activeNotification.value = null
    }
  }

  function clearTask(key: string): void {
    const existing = tasks.value[key]
    if (existing?.id) void aiTaskApi.deleteTask(existing.id).catch(() => {})
    stopTimer(key)
    runningPromises.delete(key)
    delete tasks.value[key]
    sessionStorage.removeItem(`${STORAGE_PREFIX}${key}`)
    syncPolling()
  }

  function clearCompleted(): void {
    for (const [key, t] of Object.entries(tasks.value)) {
      if (t.status === 'success' || t.status === 'failed') {
        if (t.id) void aiTaskApi.deleteTask(t.id).catch(() => {})
        stopTimer(key)
        runningPromises.delete(key)
        delete tasks.value[key]
        sessionStorage.removeItem(`${STORAGE_PREFIX}${key}`)
      }
    }
    syncPolling()
  }

  return {
    tasks, activeNotification, runningTasks, hasRunningTasks, maxRunningElapsed,
    recentTasks, recentCompletedTasks, getTask, fetchActiveTasks, startTask,
    dismissNotification, clearTask, clearCompleted,
  }
})
