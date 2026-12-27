import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { BizError, type JobApplicationStage, type JobDetailVO } from '@mindforge/shared'

import { jobApi } from '@/api/job'

export const JOB_STAGE_LABELS: Record<JobApplicationStage, string> = {
  WISHLIST: '心愿 / 待投递',
  APPLIED: '已投递',
  SCREENING: '初筛 / 笔试',
  INTERVIEW_1: '技术一面',
  INTERVIEW_2: '技术二面 / 终面',
  HR: 'HR 面 / 谈薪',
  OFFER: '已获 Offer',
  REJECTED: '未通过 / 已归档',
}

/**
 * 职位详情页的状态与交互：加载、同步解析、原文高亮定位、来源链接白名单、
 * 弹窗开关与返回列表。
 */
export function useJobDetail() {
  const route = useRoute()
  const router = useRouter()

  const id = computed(() => String(route.params.id))
  const loading = ref(false)
  const parsing = ref(false)
  const crmDialogVisible = ref(false)
  const detail = ref<JobDetailVO | null>(null)

  /** 结构化里被点中的值 —— 点它就在左边原文里高亮 */
  const highlight = ref('')
  const missNote = ref('')

  const rawRef = ref<HTMLElement>()

  /**
   * 编辑弹窗。
   * ★ 详情页也要能改 —— 看完 AI 解析出来的要求，往往就想顺手补一下 JD。
   *   让用户退回列表再点编辑是多余的。
   *   直接传 detail 就行：JobDetailVO 在结构上包含 JobVO 的所有字段。
   */
  const formVisible = ref(false)

  function fail(e: unknown, fallback: string): void {
    ElMessage.error(e instanceof BizError ? e.message : fallback)
  }

  async function load(): Promise<void> {
    loading.value = true
    try {
      detail.value = await jobApi.detail(id.value)
    } catch (e) {
      fail(e, '加载失败')
    } finally {
      loading.value = false
    }
  }

  /**
   * 解析。
   * ⚠️ 职位解析是**同步接口** —— 请求会挂到模型出结果，可能要几十秒。
   *    返回的就是解析后的完整详情，不用再拉一次。
   */
  async function onParse(): Promise<void> {
    parsing.value = true
    try {
      detail.value = await jobApi.parse(id.value)
      ElMessage.success('解析完成')
    } catch (e) {
      fail(e, '解析失败')
      // 失败时后端把 parseStatus 置成 FAILED 并记了原因，重新拉一次让用户看到
      await load()
    } finally {
      parsing.value = false
    }
  }

  /**
   * 把原文按 `highlight` 切成三段。
   * ⚠️ 用 indexOf 不用正则 —— 技能名里可能有 `C++`、`(Java)` 这种带元字符的字符串。
   */
  const rawParts = computed(() => {
    const text = detail.value?.rawContent ?? ''
    const needle = highlight.value
    if (!text || !needle) return { before: text, hit: '', after: '' }

    const i = text.toLowerCase().indexOf(needle.toLowerCase())
    if (i < 0) return { before: text, hit: '', after: '' }

    return {
      before: text.slice(0, i),
      hit: text.slice(i, i + needle.length),
      after: text.slice(i + needle.length),
    }
  })

  async function locate(value: string | null | undefined): Promise<void> {
    if (!value) return
    highlight.value = value
    missNote.value = ''
    await nextTick()

    if (!rawParts.value.hit) {
      missNote.value = `「${value}」在原文里没找到 —— 可能是 AI 归纳过的说法，不是原句照抄。`
      return
    }
    rawRef.value?.querySelector('mark')?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }

  const safeSourceUrl = computed(() => {
    const url = detail.value?.sourceUrl?.trim()
    return url && /^https?:\/\//i.test(url) ? url : null
  })

  function scrollToMatch(): void {
    const el = document.getElementById('job-match-section')
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  function goBack(): void {
    void router.push({ name: 'jobs' })
  }

  watch(id, () => {
    highlight.value = ''
    missNote.value = ''
  })

  onMounted(load)

  return {
    id,
    loading,
    parsing,
    crmDialogVisible,
    formVisible,
    detail,
    rawRef,
    rawParts,
    missNote,
    safeSourceUrl,
    STAGE_LABELS: JOB_STAGE_LABELS,
    load,
    onParse,
    locate,
    scrollToMatch,
    goBack,
  }
}
