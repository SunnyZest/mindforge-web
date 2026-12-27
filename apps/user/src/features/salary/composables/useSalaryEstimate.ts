import { onMounted, reactive, ref } from 'vue'

import { BizError, type SalaryEstimateVO } from '@mindforge/shared'

import { salaryApi } from '@/api/salary'

import { toYuan } from '../salaryMeta'

export interface SalaryFormState {
  city: string
  position: string
  yearsOfExperience: number
  education: string
  companyType: string
  skills: string[]
}

/**
 * 薪酬测算页的状态与动作：估算表单、提交、结果、历史分页与回看。
 *
 * ★ 这一页最重要的不是把数字画得好看，而是**别让人把它当行情**：
 *   1. 标题与说明里写清「AI 估算」，页面上不出现「市场均价」这类词；
 *   2. 置信度与免责声明永远可见，不折叠、不藏进 tooltip；
 *   3. 不展示样本量 —— 后端没有，编一个比不给更糟。
 */
export function useSalaryEstimate() {
  const form = reactive<SalaryFormState>({
    city: '',
    position: '',
    yearsOfExperience: 3,
    education: '',
    companyType: '',
    skills: [],
  })

  /** 用户按「万」填，提交时换成元 —— 后端只认元 */
  const currentSalaryWan = ref<number | null>(null)

  const loading = ref(false)
  const result = ref<SalaryEstimateVO | null>(null)

  const history = ref<SalaryEstimateVO[]>([])
  const historyTotal = ref(0)
  const historyPage = ref(1)
  const historyLoading = ref(false)

  function fail(e: unknown, fallback: string): void {
    ElMessage.error(e instanceof BizError ? e.message : fallback)
  }

  async function estimate(): Promise<void> {
    if (!form.city.trim() || !form.position.trim()) {
      ElMessage.warning('城市和岗位是必填的')
      return
    }

    loading.value = true
    try {
      result.value = await salaryApi.estimate({
        city: form.city.trim(),
        position: form.position.trim(),
        yearsOfExperience: form.yearsOfExperience,
        education: form.education || undefined,
        companyType: form.companyType || undefined,
        skills: form.skills.length ? form.skills : undefined,
        currentAnnualSalary: toYuan(currentSalaryWan.value),
      })

      if (result.value.cached) {
        ElMessage.info('参数没变，直接给你上次的结果（7 天内同参数不重复估算）')
      }
      await loadHistory(1)
    } catch (e) {
      fail(e, '估算失败，请稍后重试')
    } finally {
      loading.value = false
    }
  }

  async function loadHistory(page = historyPage.value): Promise<void> {
    historyLoading.value = true
    try {
      const res = await salaryApi.history({ page, pageSize: 10 })
      history.value = res.records
      historyTotal.value = res.total
      historyPage.value = page
    } catch (e) {
      fail(e, '加载历史失败')
    } finally {
      historyLoading.value = false
    }
  }

  /** 点历史记录回看（不是重新估算，所以不显示 cached 提示） */
  function showHistory(item: SalaryEstimateVO): void {
    result.value = item
  }

  onMounted(() => {
    void loadHistory(1)
  })

  return {
    form,
    currentSalaryWan,
    loading,
    result,
    history,
    historyTotal,
    historyPage,
    historyLoading,
    estimate,
    loadHistory,
    showHistory,
  }
}
