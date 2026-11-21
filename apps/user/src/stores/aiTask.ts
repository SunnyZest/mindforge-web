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
  } catch { /* 忽略 sessionStorage 满或隐私模式 */ }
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

  // 内存保存活跃的 Promise 与计时器
  const runningPromises = new Map<string, Promise<unknown>>()
  const timers = new Map<string, ReturnType<typeof setInterval>>()

  /** 所有正在运行的任务 */
  const runningTasks = computed(() =>
    Object.values(tasks.value).filter((t) => t.status === 'running'),
  )

  /** 是否有正在运行的后台任务 */
  const hasRunningTasks = computed(() => runningTasks.value.length > 0)

  /** 当前最长的已运行秒数（用于顶栏胶囊概览展示） */
  const maxRunningElapsed = computed(() => {
    if (!runningTasks.value.length) return 0
    return Math.max(...runningTasks.value.map((t) => t.elapsed))
  })

  /** 最近的任务列表（按开始时间倒序，最多保留 10 条） */
  const recentTasks = computed(() =>
    Object.values(tasks.value)
      .slice()
      .sort((a, b) => b.startTime - a.startTime)
      .slice(0, 10),
  )

  /** 最近已完成或失败的任务 */
  const recentCompletedTasks = computed(() =>
    Object.values(tasks.value)
      .filter((t) => t.status === 'success' || t.status === 'failed')
      .sort((a, b) => (b.endTime ?? 0) - (a.endTime ?? 0))
      .slice(0, 5),
  )

  /** 拉取服务端持久化的活跃及近期慢任务（跨设备/多标签页同步） */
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

        if (!tasks.value[r.taskKey]) {
          const startTime = r.createdAt ? new Date(r.createdAt).getTime() : Date.now()
          const endTime = r.finishedAt ? new Date(r.finishedAt).getTime() : undefined
          tasks.value[r.taskKey] = {
            id: r.id,
            key: r.taskKey,
            title: r.title,
            category: r.taskType,
            status: r.status.toLowerCase() as AiTaskStatus,
            startTime,
            endTime,
            elapsed: r.elapsedSeconds || 0,
            targetRoute: r.targetRoute || undefined,
            result: parsedResult,
            error: r.errorMessage || undefined,
            notified: true,
          }
        }
      }
    } catch {
      // 网络离线或接口异常时不阻断本地 UI
    }
  }

  /** 获取单个任务对象（优先从内存，无则从 sessionStorage 恢复缓存） */
  function getTask<T = unknown>(key: string): AiTaskItem<T> | undefined {
    if (tasks.value[key]) {
      return tasks.value[key] as AiTaskItem<T>
    }
    const cachedResult = loadFromSession<T>(key)
    if (cachedResult !== undefined) {
      const restoredTask: AiTaskItem<T> = {
        id: key,
        key,
        title: '已缓存的 AI 分析',
        status: 'success',
        startTime: Date.now(),
        endTime: Date.now(),
        elapsed: 0,
        result: cachedResult,
        notified: true,
      }
      tasks.value[key] = restoredTask as AiTaskItem<unknown>
      return restoredTask
    }
    return undefined
  }

  /**
   * 启动一个全局后台任务。
   * 如果同 key 任务正在运行，则直接返回已有 Promise，自动防重复提交。
   */
  async function startTask<T>(options: StartTaskOptions<T>): Promise<T> {
    const { key, title, targetRoute, category, runner } = options

    // 若当前同 key 任务正在运行中，则直接复用当前正在执行的 Promise
    if (tasks.value[key]?.status === 'running' && runningPromises.has(key)) {
      return runningPromises.get(key) as Promise<T>
    }

    // 清理旧计时器
    if (timers.has(key)) {
      clearInterval(timers.get(key)!)
      timers.delete(key)
    }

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

    // 开启 1 秒递增秒表
    const timer = setInterval(() => {
      const current = tasks.value[key]
      if (current && current.status === 'running') {
        current.elapsed += 1
      }
    }, 1000)
    timers.set(key, timer)

    // 异步登记至服务端，不阻塞本地执行
    void aiTaskApi
      .createTask({
        taskKey: key,
        taskType: category || 'general',
        title,
        targetRoute: typeof targetRoute === 'string' ? targetRoute : undefined,
      })
      .then((res) => {
        if (res?.id) {
          task.id = res.id
        }
      })
      .catch(() => {})

    const promise = (async () => {
      try {
        const result = await runner()
        task.status = 'success'
        task.endTime = Date.now()
        task.result = result
        task.notified = false
        activeNotification.value = task as AiTaskItem<unknown>
        saveToSession(key, result)

        if (task.id) {
          void aiTaskApi
            .updateTask(task.id, {
              status: 'SUCCESS',
              elapsedSeconds: task.elapsed,
              resultJson: typeof result === 'object' ? JSON.stringify(result) : String(result),
            })
            .catch(() => {})
        }
        return result
      } catch (err: unknown) {
        task.status = 'failed'
        task.endTime = Date.now()
        const errMsg = err instanceof Error ? err.message : String(err)
        task.error = errMsg
        task.notified = false
        activeNotification.value = task as AiTaskItem<unknown>

        if (task.id) {
          void aiTaskApi
            .updateTask(task.id, {
              status: 'FAILED',
              elapsedSeconds: task.elapsed,
              errorMessage: errMsg,
            })
            .catch(() => {})
        }
        throw err
      } finally {
        if (timers.has(key)) {
          clearInterval(timers.get(key)!)
          timers.delete(key)
        }
        runningPromises.delete(key)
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
    delete tasks.value[key]
    sessionStorage.removeItem(`${STORAGE_PREFIX}${key}`)
  }

  function clearCompleted(): void {
    for (const [key, t] of Object.entries(tasks.value)) {
      if (t.status === 'success' || t.status === 'failed') {
        if (t.id) void aiTaskApi.deleteTask(t.id).catch(() => {})
        delete tasks.value[key]
        sessionStorage.removeItem(`${STORAGE_PREFIX}${key}`)
      }
    }
  }

  return {
    tasks,
    activeNotification,
    runningTasks,
    hasRunningTasks,
    maxRunningElapsed,
    recentTasks,
    recentCompletedTasks,
    getTask,
    fetchActiveTasks,
    startTask,
    dismissNotification,
    clearTask,
    clearCompleted,
  }
})
