import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  BizError,
  type OptimizeTarget,
  type ResumeOptimizeItem,
  type ResumeOptimizeVO,
} from '@mindforge/shared'

import { streamTask, taskApi, type AsyncTaskEvent, type AsyncTaskStatus } from '@/api/task'
import { useAiTaskStore } from '@/stores/aiTask'

export const OPTIMIZE_TARGETS: { value: OptimizeTarget | ''; label: string }[] = [
  { value: '', label: '整体' },
  { value: 'SUMMARY', label: '个人总结' },
  { value: 'WORK_EXPERIENCE', label: '工作经历' },
  { value: 'PROJECT_EXPERIENCE', label: '项目经历' },
  { value: 'SKILLS', label: '技能' },
  { value: 'EDUCATION', label: '教育经历' },
]

export const TARGET_LABEL: Record<string, string> = Object.fromEntries(
  OPTIMIZE_TARGETS.filter((t) => t.value).map((t) => [t.value, t.label]),
)

const TASK_TYPE = 'RESUME_OPTIMIZE'
const TERMINAL_STATUS: ReadonlySet<AsyncTaskStatus> = new Set(['SUCCESS', 'FAILED'])

function parseTime(value?: string | null): number {
  if (!value) return Date.now()
  const ms = Date.parse(value)
  return Number.isNaN(ms) ? Date.now() : ms
}

function fail(e: unknown, fallback: string): void {
  ElMessage.error(e instanceof BizError ? e.message : fallback)
}

export function useResumeOptimizeSession(options: {
  resumeId: string
  onApplyRewrite?: (item: ResumeOptimizeItem) => void
}) {
  const taskStore = useAiTaskStore()

  const result = ref<ResumeOptimizeVO | null>(null)
  const appliedSet = ref<Set<number>>(new Set())
  const target = ref<OptimizeTarget | ''>('')

  /** 真实任务状态，全部来自后端 SSE，不做任何前端模拟 */
  const running = ref(false)
  const elapsed = ref(0)
  const stage = ref('')
  const progress = ref(0)
  const logs = ref<string[]>([])
  const estimatedSeconds = ref(90)

  const taskKey = computed(() => `resume-optimize:${options.resumeId}`)
  const taskIdStorageKey = computed(() => `mf_resume_opt_task_${options.resumeId}`)

  let timer: ReturnType<typeof setInterval> | null = null
  let controller: AbortController | null = null
  let startedAt = 0
  let syncedToStore = false

  const rewrites = computed<ResumeOptimizeItem[]>(
    () => result.value?.items.filter((i) => !i.needsFact) ?? [],
  )
  const needFacts = computed<ResumeOptimizeItem[]>(
    () => result.value?.items.filter((i) => i.needsFact) ?? [],
  )

  function stopTimer(): void {
    if (timer) {
      clearInterval(timer)
      timer = null
    }
  }

  function startTimer(startMs: number): void {
    startedAt = startMs
    elapsed.value = Math.max(0, Math.floor((Date.now() - startMs) / 1000))
    stopTimer()
    timer = setInterval(() => {
      elapsed.value = Math.max(elapsed.value + 1, Math.floor((Date.now() - startedAt) / 1000))
    }, 1000)
  }

  function pushLog(text?: string | null): void {
    const line = (text || '').trim()
    if (!line) return
    if (logs.value[logs.value.length - 1] === line) return
    logs.value = [...logs.value, line]
  }

  function applySnapshot(status: AsyncTaskStatus, currentStage?: string | null,
                         currentProgress?: number | null, errorMsg?: string | null): void {
    if (currentStage) stage.value = currentStage
    if (typeof currentProgress === 'number' && currentProgress > 0) progress.value = currentProgress
    if (status === 'FAILED' && errorMsg) pushLog(errorMsg)
  }

  async function applyTerminal(taskId: string): Promise<void> {
    try {
      const st = await taskApi.status(taskId)
      if (st.status === 'SUCCESS') {
        const data = (st.result ?? null) as ResumeOptimizeVO | null
        if (data) {
          result.value = data
          appliedSet.value = new Set()
          if (data.truncated) ElMessage.warning('简历较长，这次只分析了前面一段')
        }
      } else if (st.status === 'FAILED') {
        ElMessage.error(st.errorMsg || 'AI 优化失败，请稍后重试')
      }
    } catch (e) {
      fail(e, 'AI 优化失败，请稍后重试')
    }
  }

  function handleEvent(taskId: string, event: AsyncTaskEvent): void {
    applySnapshot(event.status, event.stage, event.progress, event.errorMsg)
    pushLog(event.log)

    // 首个阶段事件到达时，后端已经把任务写进 user_ai_task；
    // 此时同步一次，顶部全局胶囊与「可离开页面」的提示才是真的。
    if (!syncedToStore && event.status !== 'SUCCESS' && event.status !== 'FAILED') {
      syncedToStore = true
      void taskStore.fetchActiveTasks()
    }

    if (TERMINAL_STATUS.has(event.status)) {
      running.value = false
      stopTimer()
      void applyTerminal(taskId)
    }
  }

  async function attach(taskId: string): Promise<void> {
    controller?.abort()
    controller = new AbortController()

    try {
      await streamTask(taskId, { onEvent: (e) => handleEvent(taskId, e) }, controller.signal)
    } catch {
      // 用户主动离开页面会 abort，不算失败；其它异常走一次状态兜底
      if (controller.signal.aborted) return
      const st = await taskApi.status(taskId).catch(() => null)
      if (st && TERMINAL_STATUS.has(st.status)) {
        handleEvent(taskId, {
          taskId,
          status: st.status,
          stage: st.currentStage,
          progress: st.progress,
          errorMsg: st.errorMsg,
        })
        return
      }
      running.value = false
      stopTimer()
      ElMessage.error('与后台任务的连接断开，稍后刷新页面可继续查看结果')
      return
    }

    // 事件流正常结束但没收到终态（例如服务重启）：再查一次，避免一直转圈
    if (!running.value) return
    const st = await taskApi.status(taskId).catch(() => null)
    if (st && TERMINAL_STATUS.has(st.status)) {
      handleEvent(taskId, {
        taskId,
        status: st.status,
        stage: st.currentStage,
        progress: st.progress,
        errorMsg: st.errorMsg,
      })
    }
  }

  async function run(): Promise<void> {
    if (running.value) return

    const currentTarget = target.value || undefined
    logs.value = []
    stage.value = 'PREPARING'
    progress.value = 0
    estimatedSeconds.value = 90
    syncedToStore = false
    running.value = true
    startTimer(Date.now())

    try {
      const submitted = await taskApi.submit({
        taskType: TASK_TYPE,
        bizId: options.resumeId,
        params: { target: currentTarget },
      })
      estimatedSeconds.value = submitted.estimatedSeconds || 90
      sessionStorage.setItem(taskIdStorageKey.value, submitted.taskId)
      // 后端同时会写 user_ai_task，让顶部全局胶囊和跨页通知保持同步
      void taskStore.fetchActiveTasks()
      await attach(submitted.taskId)
    } catch (e) {
      running.value = false
      stopTimer()
      fail(e, 'AI 优化失败，请稍后重试')
    }
  }

  async function restore(): Promise<void> {
    // 1. 先看本地任务缓存（上次结果直接展示，不再重复请求）
    const cached = taskStore.getTask<ResumeOptimizeVO>(taskKey.value)?.result
    if (cached && !result.value) {
      result.value = cached
    }

    // 2. 有正在跑的任务：接管 SSE，继续展示真实进度
    const active = await taskApi.active(TASK_TYPE, options.resumeId).catch(() => null)
    if (active?.taskId) {
      stage.value = active.currentStage || 'PREPARING'
      progress.value = active.progress || 0
      running.value = true
      startTimer(parseTime(active.createdAt))
      void attach(active.taskId)
      return
    }

    // 3. 流断过但任务已完成：用 taskId 补一次结果
    const savedTaskId = sessionStorage.getItem(taskIdStorageKey.value)
    if (!savedTaskId) return
    const st = await taskApi.status(savedTaskId).catch(() => null)
    if (st?.status === 'SUCCESS' && st.result && !result.value) {
      result.value = st.result as ResumeOptimizeVO
    }
  }

  async function copy(text: string | null): Promise<void> {
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      ElMessage.success('已复制')
    } catch {
      ElMessage.warning('复制失败，请手动选中文本')
    }
  }

  function onApply(item: ResumeOptimizeItem, idx: number): void {
    options.onApplyRewrite?.(item)
    const next = new Set(appliedSet.value)
    next.add(idx)
    appliedSet.value = next
  }

  watch(target, () => {
    // 切换分析范围后，旧结果不再对应当前选择；正在跑的任务不动它
    if (!running.value) {
      result.value = null
      appliedSet.value = new Set()
      logs.value = []
      stage.value = ''
      progress.value = 0
    }
  })

  onMounted(() => {
    void restore()
  })

  onBeforeUnmount(() => {
    controller?.abort()
    stopTimer()
  })

  return {
    target,
    result,
    running,
    elapsed,
    stage,
    progress,
    logs,
    estimatedSeconds,
    appliedSet,
    rewrites,
    needFacts,
    run,
    copy,
    onApply,
  }
}
