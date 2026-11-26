import { computed, onMounted, ref, watch, type Ref } from 'vue'
import { BizError, type ResumeJobAnalysisVO, type ResumeVO } from '@mindforge/shared'
import { resumeApi } from '@/api/resume'
import { useAiTask } from '@/composables/useAiTask'

export interface UseResumeJobMatchSessionOptions {
  jobId: string
  jobTitle?: string
  /** 必须是 ref/getter：详情是异步加载的，直接传布尔值会永远停在初始的 false */
  jobParsed: Ref<boolean>
}

export function useResumeJobMatchSession(options: UseResumeJobMatchSessionOptions) {
  // ---------- 简历列表与选择 ----------
  const resumes = ref<ResumeVO[]>([])
  const loadingResumes = ref(false)
  const selectedResumeId = ref('')

  // ---------- 匹配分析结果 ----------
  const analysis = ref<ResumeJobAnalysisVO | null>(null)
  const loadingAnalysis = ref(false)

  const taskKey = computed(() => `job-match:${selectedResumeId.value}:${options.jobId}`)
  const { running, elapsed, result: cachedResult, start: startAiTask } = useAiTask<ResumeJobAnalysisVO>(taskKey)

  watch(
    cachedResult,
    (val) => {
      if (val && !analysis.value) {
        analysis.value = val
      }
    },
    { immediate: true },
  )

  const selectedResume = computed(() =>
    resumes.value.find((r) => String(r.id) === String(selectedResumeId.value)),
  )

  /** 是否具备分析前置条件 */
  const canAnalyze = computed(() => {
    if (!selectedResume.value) return false
    return options.jobParsed.value && selectedResume.value.parseStatus === 'SUCCESS'
  })

  /** 前置未满足原因提示 */
  const analyzeDisabledReason = computed(() => {
    if (!selectedResumeId.value) return '请先选择一份简历'
    if (!options.jobParsed.value) return '请先解析本职位 JD'
    if (selectedResume.value?.parseStatus !== 'SUCCESS') return '所选简历尚未解析完成'
    return ''
  })

  function fail(e: unknown, fallback: string): void {
    ElMessage.error(e instanceof BizError ? e.message : fallback)
  }

  async function loadResumes(): Promise<void> {
    loadingResumes.value = true
    try {
      const data = await resumeApi.page({ page: 1, pageSize: 50 })
      resumes.value = data.records
      const parsedOne = data.records.find((r) => r.parseStatus === 'SUCCESS')
      if (parsedOne) {
        selectedResumeId.value = String(parsedOne.id)
      } else if (data.records.length > 0) {
        selectedResumeId.value = String(data.records[0].id)
      }
    } catch (e) {
      fail(e, '加载简历列表失败')
    } finally {
      loadingResumes.value = false
    }
  }

  async function loadAnalysis(): Promise<void> {
    if (!selectedResumeId.value || !options.jobId) {
      analysis.value = null
      return
    }

    loadingAnalysis.value = true
    try {
      analysis.value = await resumeApi.getMatch({
        resumeId: selectedResumeId.value,
        jobId: options.jobId,
      })
    } catch (e) {
      if (e instanceof BizError && e.code === 40413) {
        // 40413 表示尚未进行过匹配分析，属于正常空状态
        analysis.value = null
      } else {
        fail(e, '查询匹配历史失败')
      }
    } finally {
      loadingAnalysis.value = false
    }
  }

  /** 触发 AI 岗位匹配分析（全局后台任务接管，100~200 秒可切走浏览） */
  async function onStartMatch(): Promise<void> {
    if (!canAnalyze.value) {
      ElMessage.warning(analyzeDisabledReason.value)
      return
    }

    try {
      const res = await startAiTask(
        `岗位匹配分析（${options.jobTitle || '目标岗位'}）`,
        () =>
          resumeApi.match({
            resumeId: selectedResumeId.value,
            jobId: options.jobId,
          }),
        { path: `/jobs/${options.jobId}` },
        'match',
      )
      if (res) {
        analysis.value = res
        ElMessage.success('匹配分析完成')
      }
    } catch (e) {
      fail(e, '岗位匹配分析失败，请稍后重试')
    }
  }

  watch(selectedResumeId, () => {
    void loadAnalysis()
  })

  onMounted(async () => {
    await loadResumes()
    if (selectedResumeId.value) {
      await loadAnalysis()
    }
  })

  return {
    resumes,
    loadingResumes,
    selectedResumeId,
    selectedResume,
    analysis,
    loadingAnalysis,
    running,
    elapsed,
    canAnalyze,
    analyzeDisabledReason,
    onStartMatch,
    loadResumes,
    loadAnalysis,
  }
}
