import { ref } from 'vue'
import { describe, expect, it } from 'vitest'

import type {
  AnalysisCategory,
  AnalysisVerdict,
  ResumeJobAnalysisItemVO,
  ResumeJobAnalysisVO,
} from '@mindforge/shared'

import { CATEGORY_LABELS, VERDICT_META, useJobMatchScore } from './useJobMatchScore'

function item(
  verdict: AnalysisVerdict,
  category: AnalysisCategory = 'SKILL',
  evidence: string | null = null,
): ResumeJobAnalysisItemVO {
  return { category, requirement: `${verdict}-${category}`, verdict, evidence, advice: '建议' }
}

function makeAnalysis(overrides: Partial<ResumeJobAnalysisVO> = {}): ResumeJobAnalysisVO {
  return {
    analysisId: 'a1',
    resumeId: 'r1',
    jobId: 'j1',
    overallScore: 80,
    summary: '总结',
    items: [],
    matchedSkills: [],
    missingSkills: [],
    matchedExperience: [],
    missingExperience: [],
    suggestions: [],
    createdAt: '2026-12-01T10:00:00',
    ...overrides,
  }
}

describe('useJobMatchScore（简历-岗位匹配分析）', () => {
  it('结论元信息覆盖 5 类，且紧急度序号不重复（真实缺口排最前，已匹配排最后）', () => {
    expect(Object.keys(VERDICT_META).sort()).toEqual(
      ['EXPRESSION_GAP', 'INSUFFICIENT_EVIDENCE', 'MATCHED', 'REAL_GAP', 'UNCERTAIN'].sort(),
    )
    const orders = Object.values(VERDICT_META).map((m) => m.order)
    expect(new Set(orders).size).toBe(5)
    expect(VERDICT_META.REAL_GAP.order).toBeLessThan(VERDICT_META.MATCHED.order)
    expect(CATEGORY_LABELS).toEqual({ SKILL: '技能', EXPERIENCE: '经历', EDUCATION: '学历', OTHER: '综合' })
  })

  it('sortedItems 按紧急度排序（与接口返回顺序无关）；切换 Tab 只保留对应结论', () => {
    const analysis = ref<ResumeJobAnalysisVO | null>(
      makeAnalysis({
        items: [
          item('MATCHED'),
          item('REAL_GAP'),
          item('UNCERTAIN'),
          item('EXPRESSION_GAP'),
          item('INSUFFICIENT_EVIDENCE'),
          item('REAL_GAP', 'EXPERIENCE'),
        ],
      }),
    )
    const view = useJobMatchScore({ analysis })

    expect(view.activeTab.value).toBe('ALL')
    expect(view.sortedItems.value.map((i) => i.verdict)).toEqual([
      'REAL_GAP',
      'REAL_GAP',
      'EXPRESSION_GAP',
      'INSUFFICIENT_EVIDENCE',
      'UNCERTAIN',
      'MATCHED',
    ])

    view.activeTab.value = 'REAL_GAP'
    expect(view.sortedItems.value).toHaveLength(2)
    expect(view.sortedItems.value.every((i) => i.verdict === 'REAL_GAP')).toBe(true)

    view.activeTab.value = 'MATCHED'
    expect(view.sortedItems.value).toHaveLength(1)

    expect(view.countByVerdict.value).toEqual({
      ALL: 6,
      MATCHED: 1,
      REAL_GAP: 2,
      UNCERTAIN: 1,
      EXPRESSION_GAP: 1,
      INSUFFICIENT_EVIDENCE: 1,
    })

    // 分析数据更新后统计跟着变（分析还在生成 / 重新匹配）
    analysis.value = makeAnalysis({ items: [item('MATCHED')] })
    expect(view.countByVerdict.value).toEqual({ ALL: 1, MATCHED: 1 })
    expect(view.sortedItems.value).toHaveLength(1)
  })

  it('还没有分析结果：列表为空、计数只有 ALL=0、雷达图无维度', () => {
    const view = useJobMatchScore({ analysis: ref(null) })

    expect(view.sortedItems.value).toEqual([])
    expect(view.countByVerdict.value).toEqual({ ALL: 0 })
    expect(view.radarDimensions.value).toEqual([])
  })

  it('五维雷达：技能 / 经验按命中比例，学历按 MATCHED 占比，论证按有依据项占比', () => {
    const analysis = ref<ResumeJobAnalysisVO | null>(
      makeAnalysis({
        overallScore: 80,
        matchedSkills: ['Java', 'Redis'],
        missingSkills: ['K8s'],
        matchedExperience: ['3 年后端'],
        missingExperience: [],
        items: [
          item('MATCHED', 'SKILL', '有依据'),
          item('REAL_GAP', 'SKILL', null),
          item('MATCHED', 'EDUCATION', null),
          item('REAL_GAP', 'EDUCATION', null),
        ],
      }),
    )
    const view = useJobMatchScore({ analysis })

    expect(view.radarDimensions.value).toEqual([
      { name: '核心技能', value: 67 },
      { name: '工程经验', value: 100 },
      { name: '硬性门槛', value: 50 },
      // 4 项里 2 项是 MATCHED（算有依据），REAL_GAP 无 evidence → 2/4 = 50
      { name: '论证置信', value: 50 },
      { name: '综合契合', value: 80 },
    ])
  })

  it('雷达缺数据时的兜底：没有技能/经验条目用总分推算，没有学历项给 85，没有条目给 70', () => {
    const view = useJobMatchScore({
      analysis: ref<ResumeJobAnalysisVO | null>(makeAnalysis({ overallScore: 80 })),
    })
    expect(view.radarDimensions.value).toEqual([
      { name: '核心技能', value: 80 },
      { name: '工程经验', value: 75 },
      { name: '硬性门槛', value: 85 },
      { name: '论证置信', value: 70 },
      { name: '综合契合', value: 80 },
    ])

    // overallScore 为 0（后端还没打分）：技能回退 75、经验被夹在 50、综合回退 70
    const zero = useJobMatchScore({
      analysis: ref<ResumeJobAnalysisVO | null>(makeAnalysis({ overallScore: 0 })),
    })
    expect(zero.radarDimensions.value).toEqual([
      { name: '核心技能', value: 75 },
      { name: '工程经验', value: 50 },
      { name: '硬性门槛', value: 85 },
      { name: '论证置信', value: 70 },
      { name: '综合契合', value: 70 },
    ])
  })

  it('证据分：非 MATCHED 结论带 evidence 也算有支撑，空串不算', () => {
    const view = useJobMatchScore({
      analysis: ref<ResumeJobAnalysisVO | null>(
        makeAnalysis({
          items: [
            item('MATCHED'),
            item('EXPRESSION_GAP', 'SKILL', '简历里提过 Redis'),
            item('INSUFFICIENT_EVIDENCE', 'SKILL', '   '),
            item('UNCERTAIN', 'OTHER', null),
          ],
        }),
      ),
    })
    // 4 条里 MATCHED 与带证据的 EXPRESSION_GAP 算有依据 → 2/4 = 50
    const evidence = view.radarDimensions.value.find((d) => d.name === '论证置信')
    expect(evidence?.value).toBe(50)
  })
})
