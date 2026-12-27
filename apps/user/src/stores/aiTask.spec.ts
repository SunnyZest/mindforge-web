import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { UserAiTaskVO } from '@mindforge/shared'

const { aiTaskApi } = vi.hoisted(() => ({
  aiTaskApi: {
    getActiveTasks: vi.fn(),
    createTask: vi.fn(),
    updateTask: vi.fn(),
    deleteTask: vi.fn(),
  },
}))

vi.mock('@/api/aiTask', () => ({ aiTaskApi }))

import { useAiTaskStore } from './aiTask'

function remoteTask(overrides: Partial<UserAiTaskVO> = {}): UserAiTaskVO {
  return {
    id: 'row-1',
    userId: 1,
    taskKey: 'remote:run',
    taskType: 'interview',
    title: '远端任务',
    targetRoute: null,
    status: 'RUNNING',
    elapsedSeconds: 5,
    result: undefined,
    resultJson: null,
    errorMessage: null,
    createdAt: new Date().toISOString(),
    finishedAt: null,
    ...overrides,
  }
}

function deferred<T>() {
  let resolve!: (v: T) => void
  let reject!: (e: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe('useAiTaskStore（全局 AI 慢任务中心）', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    sessionStorage.clear()
    aiTaskApi.createTask.mockImplementation((dto: { taskKey: string }) =>
      Promise.resolve({ id: `row-${dto.taskKey}` }),
    )
    aiTaskApi.updateTask.mockResolvedValue(undefined)
    aiTaskApi.deleteTask.mockResolvedValue(undefined)
    aiTaskApi.getActiveTasks.mockResolvedValue([])
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('startTask 成功：立即登记为运行中，完成后写入结果、通知与后端', async () => {
    const store = useAiTaskStore()
    const gate = deferred<string>()
    const runner = vi.fn(() => gate.promise)

    const pending = store.startTask({
      key: 'resume:1',
      title: '简历优化',
      category: 'resume',
      targetRoute: '/resumes/1',
      runner,
    })

    expect(aiTaskApi.createTask).toHaveBeenCalledWith({
      taskKey: 'resume:1',
      taskType: 'resume',
      title: '简历优化',
      targetRoute: '/resumes/1',
    })
    expect(store.hasRunningTasks).toBe(true)
    expect(store.runningTasks).toHaveLength(1)
    expect(store.getTask('resume:1')?.status).toBe('running')

    gate.resolve('优化后的内容')
    await expect(pending).resolves.toBe('优化后的内容')

    const task = store.getTask<string>('resume:1')!
    expect(task.status).toBe('success')
    expect(task.result).toBe('优化后的内容')
    expect(task.endTime).toBeTypeOf('number')
    expect(task.notified).toBe(false)
    expect(store.activeNotification?.key).toBe('resume:1')
    expect(store.hasRunningTasks).toBe(false)
    expect(aiTaskApi.updateTask).toHaveBeenCalledWith(
      'row-resume:1',
      expect.objectContaining({ status: 'SUCCESS', resultJson: '优化后的内容' }),
    )
    // 成功结果落 sessionStorage，刷新后还能从缓存取回
    expect(sessionStorage.getItem('mf_task_cache_resume:1')).toBe(JSON.stringify('优化后的内容'))

    store.dismissNotification()
    expect(store.activeNotification).toBeNull()
    expect(store.getTask('resume:1')?.notified).toBe(true)
  })

  it('startTask 失败：原错误抛给调用方，任务记 FAILED 并上报后端', async () => {
    const store = useAiTaskStore()
    const runner = vi.fn().mockRejectedValue(new Error('模型超时'))

    await expect(
      store.startTask({ key: 'match:1', title: '岗位匹配', category: 'match', runner }),
    ).rejects.toThrow('模型超时')

    const task = store.getTask('match:1')!
    expect(task.status).toBe('failed')
    expect(task.error).toBe('模型超时')
    expect(store.activeNotification?.key).toBe('match:1')
    expect(store.hasRunningTasks).toBe(false)
    expect(aiTaskApi.updateTask).toHaveBeenCalledWith(
      'row-match:1',
      expect.objectContaining({ status: 'FAILED', errorMessage: '模型超时' }),
    )
  })

  it('同一 key 正在运行时再次 startTask：复用进行中的请求，runner 只跑一次', async () => {
    const store = useAiTaskStore()
    const gate = deferred<string>()
    const runner = vi.fn(() => gate.promise)

    const p1 = store.startTask({ key: 'k', title: 't1', runner })
    const p2 = store.startTask({ key: 'k', title: 't2', runner })

    expect(runner).toHaveBeenCalledTimes(1)
    gate.resolve('done')
    await expect(Promise.all([p1, p2])).resolves.toEqual(['done', 'done'])
    expect(store.getTask('k')?.status).toBe('success')
  })

  it('运行中每秒累计 elapsed，完成后停止计时', async () => {
    vi.useFakeTimers()
    const store = useAiTaskStore()
    const gate = deferred<string>()

    const pending = store.startTask({ key: 'slow', title: '慢任务', runner: () => gate.promise })
    await vi.advanceTimersByTimeAsync(3000)
    expect(store.getTask('slow')?.elapsed).toBeGreaterThanOrEqual(3)
    expect(store.maxRunningElapsed).toBeGreaterThanOrEqual(3)

    gate.resolve('ok')
    await pending
    const finishedElapsed = store.getTask('slow')?.elapsed
    await vi.advanceTimersByTimeAsync(5000)
    expect(store.getTask('slow')?.elapsed).toBe(finishedElapsed)
  })

  it('安全阀：超过 900 秒自动判失败并停止计时', async () => {
    vi.useFakeTimers()
    const store = useAiTaskStore()
    const gate = deferred<string>()

    const pending = store.startTask({ key: 'forever', title: '卡死任务', runner: () => gate.promise })
    await vi.advanceTimersByTimeAsync(901_000)

    const task = store.getTask('forever')!
    expect(task.status).toBe('failed')
    expect(task.error).toBe('任务耗时过长，已自动终止，请重试')
    expect(store.hasRunningTasks).toBe(false)

    gate.resolve('late')
    await pending
    store.clearTask('forever')
  })

  it('getTask：内存没有时从 sessionStorage 缓存恢复（视为成功），都没有返回 undefined', () => {
    const store = useAiTaskStore()
    sessionStorage.setItem('mf_task_cache_resume:9', JSON.stringify({ score: 88 }))

    const restored = store.getTask<{ score: number }>('resume:9')!
    expect(restored).toMatchObject({
      key: 'resume:9',
      title: '已缓存的 AI 分析',
      status: 'success',
      result: { score: 88 },
    })
    expect(store.getTask('resume:9')).toEqual(restored)
    expect(store.getTask('not-exist')).toBeUndefined()
  })

  it('clearTask：删内存、删缓存、通知后端删除并停表', async () => {
    const store = useAiTaskStore()
    const pending = store.startTask({
      key: 'resume:2',
      title: '简历优化',
      category: 'resume',
      runner: () => Promise.resolve('ok'),
    })
    await pending
    await Promise.resolve()

    store.clearTask('resume:2')

    expect(store.getTask('resume:2')).toBeUndefined()
    expect(sessionStorage.getItem('mf_task_cache_resume:2')).toBeNull()
    expect(aiTaskApi.deleteTask).toHaveBeenCalledWith('row-resume:2')
  })

  it('clearCompleted：只清成功/失败的任务，运行中的保留', async () => {
    const store = useAiTaskStore()
    const runningGate = deferred<string>()

    await store.startTask({ key: 'a', title: '成功任务', runner: () => Promise.resolve('A') })
    await store
      .startTask({ key: 'b', title: '失败任务', runner: () => Promise.reject(new Error('bad')) })
      .catch(() => undefined)
    const pendingC = store.startTask({
      key: 'c',
      title: '运行中',
      runner: () => runningGate.promise,
    })
    await Promise.resolve()

    store.clearCompleted()

    expect(Object.keys(store.tasks)).toEqual(['c'])
    expect(aiTaskApi.deleteTask).toHaveBeenCalledWith('row-a')
    expect(aiTaskApi.deleteTask).toHaveBeenCalledWith('row-b')
    expect(aiTaskApi.deleteTask).not.toHaveBeenCalledWith('row-c')
    expect(store.hasRunningTasks).toBe(true)

    runningGate.resolve('C')
    await pendingC
  })

  it('fetchActiveTasks：远端的运行中 / 已完成任务入库，并同步已有任务的最终状态', async () => {
    const store = useAiTaskStore()
    const localGate = deferred<string>()
    const localPending = store.startTask({
      key: 'local:1',
      title: '本地发起',
      category: 'interview',
      runner: () => localGate.promise,
    })

    aiTaskApi.getActiveTasks.mockResolvedValueOnce([
      remoteTask({ id: 'r-run', taskKey: 'remote:run', status: 'RUNNING', elapsedSeconds: 7 }),
      remoteTask({
        id: 'r-done',
        taskKey: 'remote:done',
        status: 'SUCCESS',
        resultJson: '{"ok":true}',
        title: '远端已完成',
      }),
      remoteTask({
        id: 'r-local',
        taskKey: 'local:1',
        status: 'SUCCESS',
        resultJson: '"来自服务端的结果"',
      }),
    ])

    await store.fetchActiveTasks()

    expect(store.getTask('remote:run')).toMatchObject({ status: 'running', elapsed: 7 })
    expect(store.getTask('remote:done')).toMatchObject({
      status: 'success',
      result: { ok: true },
      title: '远端已完成',
    })
    // 远端 resultJson 也会被缓存，供刷新后恢复
    expect(sessionStorage.getItem('mf_task_cache_remote:done')).toBe(JSON.stringify({ ok: true }))
    // 本地发起的任务被服务端标记完成 → 状态与结果合并回来
    expect(store.getTask('local:1')).toMatchObject({
      status: 'success',
      result: '来自服务端的结果',
    })

    localGate.resolve('本地结果')
    await localPending
    store.clearTask('remote:run')
  })

  it('fetchActiveTasks 失败静默；远端运行中任务每 3 秒轮询一次，清掉后停止', async () => {
    vi.useFakeTimers()
    const store = useAiTaskStore()
    aiTaskApi.getActiveTasks.mockResolvedValue([remoteTask()])

    await store.fetchActiveTasks()
    expect(aiTaskApi.getActiveTasks).toHaveBeenCalledTimes(1)
    expect(store.getTask('remote:run')?.status).toBe('running')

    await vi.advanceTimersByTimeAsync(3000)
    expect(aiTaskApi.getActiveTasks).toHaveBeenCalledTimes(2)

    store.clearTask('remote:run')
    await vi.advanceTimersByTimeAsync(9000)
    expect(aiTaskApi.getActiveTasks).toHaveBeenCalledTimes(2)

    aiTaskApi.getActiveTasks.mockRejectedValueOnce(new Error('offline'))
    await expect(store.fetchActiveTasks()).resolves.toBeUndefined()
  })
})
