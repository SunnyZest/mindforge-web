import { computed, ref, watch } from 'vue'
import {
  BizError,
  type OptimizeTarget,
  type ResumeOptimizeItem,
  type ResumeOptimizeVO,
} from '@mindforge/shared'
import { resumeApi } from '@/api/resume'
import { useAiTask } from '@/composables/useAiTask'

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

export function useResumeOptimizeSession(options: {
  resumeId: string
  onApplyRewrite?: (item: ResumeOptimizeItem) => void
}) {
  const result = ref<ResumeOptimizeVO | null>(null)
  const appliedSet = ref<Set<number>>(new Set())
  const target = ref<OptimizeTarget | ''>('')

  const taskKey = computed(() => `resume-optimize:${options.resumeId}`)
  const { running, elapsed, result: cachedResult, start: startAiTask } = useAiTask<ResumeOptimizeVO>(taskKey)

  watch(
    cachedResult,
    (val) => {
      if (val && !result.value) {
        result.value = val
      }
    },
    { immediate: true },
  )

  const rewrites = computed<ResumeOptimizeItem[]>(
    () => result.value?.items.filter((i) => !i.needsFact) ?? [],
  )
  const needFacts = computed<ResumeOptimizeItem[]>(
    () => result.value?.items.filter((i) => i.needsFact) ?? [],
  )

  function fail(e: unknown, fallback: string): void {
    ElMessage.error(e instanceof BizError ? e.message : fallback)
  }

  async function run(): Promise<void> {
    const currentTarget = target.value || undefined
    const targetName = target.value ? TARGET_LABEL[target.value] : '整体'
    try {
      const res = await startAiTask(
        `简历 AI 深度优化（${targetName}）`,
        () => resumeApi.optimize(options.resumeId, { target: currentTarget }),
        { path: `/resumes/${options.resumeId}` },
        'resume',
      )
      if (res) {
        result.value = res
        appliedSet.value = new Set()
        if (res.truncated) {
          ElMessage.warning('简历较长，这次只分析了前面一段')
        }
      }
    } catch (e) {
      fail(e, 'AI 优化失败，请稍后重试')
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

  return {
    target,
    result,
    running,
    elapsed,
    appliedSet,
    rewrites,
    needFacts,
    run,
    copy,
    onApply,
  }
}
