import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { aiTaskApi } = vi.hoisted(() => ({
  aiTaskApi: {
    getActiveTasks: vi.fn(),
    createTask: vi.fn(),
    updateTask: vi.fn(),
    deleteTask: vi.fn(),
  },
}))

vi.mock('@/api/aiTask', () => ({ aiTaskApi }))

import { useAiTaskStore } from '@/stores/aiTask'

import { useAiTask } from './useAiTask'

describe('useAiTask（按 key 绑定任务的轻量封装）', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    sessionStorage.clear()
    aiTaskApi.createTask.mockResolvedValue({ id: 'row-1' })
    aiTaskApi.updateTask.mockResolvedValue(undefined)
    aiTaskApi.deleteTask.mockResolvedValue(undefined)
    aiTaskApi.getActiveTasks.mockResolvedValue([])
  })

  it('字符串 key：初始无任务；start 委托给任务中心并透传参数，运行中/结果可读', async () => {
    const task = useAiTask<string>('resume:1')
    expect(task.task.value).toBeUndefined()
    expect(task.running.value).toBe(false)
    expect(task.elapsed.value).toBe(0)
    expect(task.result.value).toBeUndefined()
    expect(task.error.value).toBeUndefined()

    let release!: (v: string) => void
    const pending = task.start(
      '简历优化',
      () =>
        new Promise<string>((resolve) => {
          release = resolve
        }),
      '/resumes/1',
      'resume',
    )

    expect(task.running.value).toBe(true)
    expect(aiTaskApi.createTask).toHaveBeenCalledWith({
      taskKey: 'resume:1',
      taskType: 'resume',
      title: '简历优化',
      targetRoute: '/resumes/1',
    })

    release('优化完成')
    await expect(pending).resolves.toBe('优化完成')
    expect(task.running.value).toBe(false)
    expect(task.result.value).toBe('优化完成')
    expect(task.task.value?.status).toBe('success')
  })

  it('任务失败时 error 暴露错误信息', async () => {
    const task = useAiTask('interview:1')

    await expect(
      task.start('出题', () => Promise.reject(new Error('模型繁忙')), undefined, 'interview'),
    ).rejects.toThrow('模型繁忙')

    expect(task.running.value).toBe(false)
    expect(task.error.value).toBe('模型繁忙')
    expect(task.task.value?.status).toBe('failed')
  })

  it('ref key：换 key 后自动切到对应任务；空 key 时 start 抛错、clear 不做事', async () => {
    const store = useAiTaskStore()
    await store.startTask({ key: 'k1', title: '任务一', runner: () => Promise.resolve('A') })
    await store.startTask({ key: 'k2', title: '任务二', runner: () => Promise.resolve('B') })

    const key = ref('k1')
    const task = useAiTask<string>(key)
    expect(task.result.value).toBe('A')

    key.value = 'k2'
    expect(task.result.value).toBe('B')

    key.value = ''
    expect(task.task.value).toBeUndefined()
    await expect(task.start('空 key', () => Promise.resolve('x'))).rejects.toThrow(
      'Task key cannot be empty',
    )
    expect(() => task.clear()).not.toThrow()
  })

  it('clear 会清掉对应 key 的任务与缓存', async () => {
    const task = useAiTask('match:1')
    await task.start('匹配', () => Promise.resolve('matched'), undefined, 'match')
    await Promise.resolve()
    expect(task.result.value).toBe('matched')

    task.clear()

    expect(task.task.value).toBeUndefined()
    expect(task.result.value).toBeUndefined()
    expect(sessionStorage.getItem('mf_task_cache_match:1')).toBeNull()
    expect(aiTaskApi.deleteTask).toHaveBeenCalledWith('row-1')
  })
})
