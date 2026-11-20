import { computed, isRef, unref, type MaybeRef } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import { useAiTaskStore, type AiTaskItem } from '@/stores/aiTask'

export function useAiTask<T = unknown>(keySource: MaybeRef<string>) {
  const store = useAiTaskStore()

  const currentKey = computed(() => (isRef(keySource) ? keySource.value : unref(keySource)))

  const task = computed<AiTaskItem<T> | undefined>(() => {
    const k = currentKey.value
    if (!k) return undefined
    return store.getTask<T>(k)
  })

  const running = computed(() => task.value?.status === 'running')
  const elapsed = computed(() => task.value?.elapsed ?? 0)
  const result = computed<T | undefined>(() => task.value?.result)
  const error = computed(() => task.value?.error)

  async function start(
    title: string,
    runner: () => Promise<T>,
    targetRoute?: RouteLocationRaw | string,
    category?: string,
  ): Promise<T> {
    const k = currentKey.value
    if (!k) {
      throw new Error('Task key cannot be empty')
    }
    return store.startTask<T>({
      key: k,
      title,
      targetRoute,
      category,
      runner,
    })
  }

  function clear(): void {
    const k = currentKey.value
    if (k) {
      store.clearTask(k)
    }
  }

  return {
    task,
    running,
    elapsed,
    result,
    error,
    start,
    clear,
  }
}
