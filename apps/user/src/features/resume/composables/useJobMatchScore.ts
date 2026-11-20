import { computed, ref, type ComputedRef, type Ref } from 'vue'
import type {
  AnalysisCategory,
  AnalysisVerdict,
  ResumeJobAnalysisItemVO,
  ResumeJobAnalysisVO,
} from '@mindforge/shared'

export interface RadarDimension {
  name: string
  value: number
}

/** 五类结论元信息（按紧急度排序：需动手的排前，已匹配排后） */
export const VERDICT_META: Record<
  AnalysisVerdict,
  { label: string; tagType: 'danger' | 'warning' | 'info' | 'success'; desc: string; order: number }
> = {
  REAL_GAP: {
    label: '真实缺口',
    tagType: 'danger',
    desc: '简历中完全没有，需要真实补齐能力或经历',
    order: 1,
  },
  EXPRESSION_GAP: {
    label: '表达缺口',
    tagType: 'warning',
    desc: '具备相关能力但描述不明确，改一句表述即可',
    order: 2,
  },
  INSUFFICIENT_EVIDENCE: {
    label: '证据不足',
    tagType: 'warning',
    desc: '提及了关键词但缺少量化指标与项目细节',
    order: 3,
  },
  UNCERTAIN: {
    label: '待确认',
    tagType: 'info',
    desc: '依据简历难以判定，需进一步沟通确认',
    order: 4,
  },
  MATCHED: {
    label: '已匹配',
    tagType: 'success',
    desc: '简历中有明确依据，高度符合岗位要求',
    order: 5,
  },
}

export const CATEGORY_LABELS: Record<AnalysisCategory, string> = {
  SKILL: '技能',
  EXPERIENCE: '经历',
  EDUCATION: '学历',
  OTHER: '综合',
}

export interface UseJobMatchScoreOptions {
  analysis: Ref<ResumeJobAnalysisVO | null> | ComputedRef<ResumeJobAnalysisVO | null>
}

export function useJobMatchScore(options: UseJobMatchScoreOptions) {
  const { analysis } = options
  const activeTab = ref<string>('ALL')

  /**
   * 按紧急程度排序并过滤列表
   * 真实缺口(1) → 表达缺口(2) → 证据不足(3) → 待确认(4) → 已匹配(5)
   */
  const sortedItems = computed<ResumeJobAnalysisItemVO[]>(() => {
    const items = [...(analysis.value?.items ?? [])]
    items.sort((a, b) => VERDICT_META[a.verdict].order - VERDICT_META[b.verdict].order)
    if (activeTab.value === 'ALL') return items
    return items.filter((i) => i.verdict === activeTab.value)
  })

  /** 统计各类型数量，显示在 Tab 上 */
  const countByVerdict = computed<Record<string, number>>(() => {
    const map: Record<string, number> = { ALL: analysis.value?.items.length ?? 0 }
    for (const item of analysis.value?.items ?? []) {
      map[item.verdict] = (map[item.verdict] ?? 0) + 1
    }
    return map
  })

  /** 五维雷达能力匹配度计算 */
  const radarDimensions = computed<RadarDimension[]>(() => {
    if (!analysis.value) return []
    const items = analysis.value.items || []

    // 1. 核心技能
    const totalSkills =
      (analysis.value.matchedSkills?.length || 0) + (analysis.value.missingSkills?.length || 0)
    const skillScore =
      totalSkills > 0
        ? Math.round(((analysis.value.matchedSkills?.length || 0) / totalSkills) * 100)
        : analysis.value.overallScore || 75

    // 2. 工程经验
    const totalExp =
      (analysis.value.matchedExperience?.length || 0) +
      (analysis.value.missingExperience?.length || 0)
    const expScore =
      totalExp > 0
        ? Math.round(((analysis.value.matchedExperience?.length || 0) / totalExp) * 100)
        : Math.max(50, Math.min(95, analysis.value.overallScore - 5))

    // 3. 硬性要求（学历/资质）
    const eduItems = items.filter((i) => i.category === 'EDUCATION')
    const eduOk = eduItems.filter((i) => i.verdict === 'MATCHED').length
    const eduScore =
      eduItems.length > 0 ? Math.round((eduOk / eduItems.length) * 100) : 85

    // 4. 论证充分度（证据支撑率）
    const itemsWithEvidence = items.filter(
      (i) => i.verdict === 'MATCHED' || (i.evidence && i.evidence.trim().length > 0),
    )
    const evidenceScore =
      items.length > 0
        ? Math.round((itemsWithEvidence.length / items.length) * 100)
        : 70

    // 5. 综合契合度
    const overall = analysis.value.overallScore || 70

    return [
      { name: '核心技能', value: skillScore },
      { name: '工程经验', value: expScore },
      { name: '硬性门槛', value: eduScore },
      { name: '论证置信', value: evidenceScore },
      { name: '综合契合', value: overall },
    ]
  })

  return {
    activeTab,
    sortedItems,
    countByVerdict,
    radarDimensions,
  }
}
