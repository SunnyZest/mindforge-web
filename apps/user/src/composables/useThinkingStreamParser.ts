import { computed, nextTick, onMounted, onUnmounted, ref, watch, type Ref } from 'vue'

export type ThinkingMode =
  | 'optimize'
  | 'match'
  | 'interview_generate'
  | 'interview_report'
  | 'custom'

export interface ThinkingStage {
  name: string
  label: string
  logs: string[]
}

export interface StageGroupItem {
  text: string
  isCurrent: boolean
  isDone: boolean
}

export interface StageGroupView {
  name: string
  label: string
  status: 'done' | 'active'
  items: StageGroupItem[]
}

export const PRESET_STAGES: Record<
  Exclude<ThinkingMode, 'custom'>,
  { title: string; sub: string; stages: ThinkingStage[] }
> = {
  optimize: {
    title: 'AI 深度简历打磨中',
    sub: '由 MindForge 推理引擎驱动，对标全站官方智库行业标杆进行多维诊断与精修…',
    stages: [
      {
        name: 'PARSE',
        label: '段落结构语义解构',
        logs: [
          '装载简历文本，识别基本信息与核心工作、项目经历段落',
          '提取核心技术栈词条，建立候选人技能拓扑图谱',
          '依据 STAR 原则对经历进行四要素解构（情境 / 任务 / 行动 / 结果）',
        ],
      },
      {
        name: 'AUDIT',
        label: '量化指标与事实溯源',
        logs: [
          '扫描经历中的业务产出数据，排查模糊及无量化支撑的空泛表述',
          '比对全站官方智库高分简历表达库，锚定资深工程师呈现标准',
          '定位「表达缺口」与「待补事实」，标记缺少真实指标的片段',
        ],
      },
      {
        name: 'REWRITE',
        label: '行业标杆精修改写',
        logs: [
          '启动语义精修：将泛化被动动词替换为高权重行动表述（主导 / 重构 / 攻坚）',
          '构建改写前后对照方案，强化性能、稳定性与业务收益呈现',
          '严格执行事实核验（Anti-Hallucination），杜绝无依据虚构经历',
        ],
      },
      {
        name: 'REPORT',
        label: '生成诊断与采纳方案',
        logs: [
          '综合多维能力评价，计算参考分并提炼简历核心优势与亮点',
          '封装支持一键采纳的逐条改写建议清单与排版建议',
          '推理收尾中，准备渲染诊断面板与改写卡片',
        ],
      },
    ],
  },
  match: {
    title: 'AI 岗位匹配度深度推演中',
    sub: '对照目标 JD 逐条进行硬性门槛排查与高维语义对齐，严防错判漏判…',
    stages: [
      {
        name: 'JD_MODEL',
        label: 'JD 核心画像建模',
        logs: [
          '扫描目标职位 JD，提炼核心技术栈、职责画像与硬性资格门槛',
          '构建胜任力评估矩阵，平衡架构设计、性能优化与工程素养权重',
          '识别 JD 隐藏考核重点与高优先级能力项',
        ],
      },
      {
        name: 'ALIGN',
        label: '双维语义深度对齐',
        logs: [
          '将候选人简历与 JD 逐条要求进行语义相似度与覆盖度比对',
          '核验核心技术栈契合度与辅助技术栈覆盖情况',
          '评估候选人主导项目的工程复杂度与目标岗位的匹配层级',
        ],
      },
      {
        name: 'GAP',
        label: '真实缺口与表达缺口排查',
        logs: [
          '排查「真实缺口」：甄别简历中尚未涉足的核心技能或业务盲区',
          '排查「表达缺口」：定位具备相关能力但未显性呈现的项目经验',
          '提取简历原文证据引用，标注佐证置信度与补充方向',
        ],
      },
      {
        name: 'SCORE',
        label: '综合评分与投递策略',
        logs: [
          '加权计算综合契合度得分，平衡硬技能与工程实践指标',
          '归类输出五类结论清单（真实缺口 / 表达缺口 / 证据不足 / 待确认 / 已匹配）',
          '装配投递行动指南，准备渲染匹配分析报告',
        ],
      },
    ],
  },
  interview_generate: {
    title: 'AI 针对性定制考卷中',
    sub: '锚定简历经历与目标岗位交集，由浅入深构建拟真追问体系…',
    stages: [
      {
        name: 'ANCHOR',
        label: '简历-JD 交集锚定',
        logs: [
          '深度交叉扫描候选人核心项目经历与目标 JD 考核重点',
          '锁定命题主干：架构设计、核心原理、真实线上故障排查与复盘',
        ],
      },
      {
        name: 'RAG_RECALL',
        label: '官方智库真题召回',
        logs: [
          '基于官方智库双路混合检索，召回对应职级的大厂高频面经考点',
          '根据目标面试难度动态校准题型梯度与考察深度',
        ],
      },
      {
        name: 'LOGIC_CHAIN',
        label: '拟真追问链路生成',
        logs: [
          '构造递进式追问逻辑：原理剖析 → 底层实现 → 极限压测 → 容灾权衡',
          '加载技术面试官角色风格，生成贴近真实场景的开放题',
        ],
      },
      {
        name: 'PACKAGE',
        label: '考卷装载就绪',
        logs: [
          '装配题目集、五维评分基准与参考要点，准备进入面试间',
        ],
      },
    ],
  },
  interview_report: {
    title: 'AI 全景面试复盘评估中',
    sub: '五维能力模型深度打分，自动归集失分题并建立薄弱点攻克方案…',
    stages: [
      {
        name: 'SEMANTIC_EVAL',
        label: '逐题深度语义评分',
        logs: [
          '逐题剖析候选人作答文本，核对核心考点与关键词覆盖度',
          '评估答案逻辑连贯性、表达条理性与实战工程深度',
        ],
      },
      {
        name: 'RADAR_WEIGHT',
        label: '五维能力雷达加权',
        logs: [
          '计算技术深度、工程规范、问题解决、逻辑表达、岗位契合五大维度分值',
          '生成能力雷达坐标与各维度针对性评语',
        ],
      },
      {
        name: 'MISTAKE_BOOK',
        label: '失分题归集与错题建档',
        logs: [
          '筛选薄弱作答题目，提炼失分根因并自动归入错题本',
          '生成参考解答要点，规划后续单题重练与刷分路径',
        ],
      },
      {
        name: 'SUMMARY',
        label: '全景复盘报告封装',
        logs: [
          '整合亮点表现、短板诊断与备考建议，准备呈现面试复盘报告',
        ],
      },
    ],
  },
}

export interface UseThinkingStreamParserOptions {
  running: Ref<boolean>
  elapsed: Ref<number>
  mode?: Ref<ThinkingMode>
  title?: Ref<string>
  subTitle?: Ref<string>
  customStages?: Ref<ThinkingStage[] | undefined>
  defaultCollapsedAfterDone?: Ref<boolean>
}

export function useThinkingStreamParser(options: UseThinkingStreamParserOptions) {
  const {
    running,
    elapsed,
    mode = ref('optimize'),
    title = ref(''),
    subTitle = ref(''),
    customStages = ref(undefined),
    defaultCollapsedAfterDone = ref(true),
  } = options

  const currentPreset = computed(() => {
    if (mode.value === 'custom') {
      return {
        title: title.value || 'AI 深度推理中',
        sub: subTitle.value || '由 MindForge 推理引擎驱动，正在进行多维度智能分析…',
        stages: customStages.value || [],
      }
    }
    const preset = PRESET_STAGES[mode.value]
    return {
      title: title.value || preset.title,
      sub: subTitle.value || preset.sub,
      stages: preset.stages,
    }
  })

  const stages = computed(() => currentPreset.value.stages)
  const totalLogsCount = computed(() => stages.value.reduce((acc, s) => acc + s.logs.length, 0))

  const revealedCount = ref(0)
  const timelineBodyRef = ref<HTMLDivElement | null>(null)
  const collapsed = ref(false)
  const hasCompleted = ref(false)
  const finalDuration = ref(0)

  let typeInterval: ReturnType<typeof setInterval> | null = null

  /** 每个阶段根据 elapsed 动态推进（每阶段约 14 秒） */
  const currentStageIndex = computed(() => {
    if (!running.value && hasCompleted.value) {
      return Math.max(0, stages.value.length - 1)
    }
    const stageCount = stages.value.length
    if (stageCount === 0) return 0
    return Math.min(stageCount - 1, Math.floor(elapsed.value / 14))
  })

  /** 按阶段分组后的可视化思考时间轴 */
  const visibleGroups = computed<StageGroupView[]>(() => {
    const groups: StageGroupView[] = []
    let remaining = revealedCount.value

    for (let sIdx = 0; sIdx < stages.value.length; sIdx++) {
      if (remaining <= 0) break
      const st = stages.value[sIdx]
      const take = Math.min(remaining, st.logs.length)
      remaining -= take

      const isLastRevealedStage = remaining === 0
      const stageDone =
        (!running.value && hasCompleted.value) ||
        sIdx < currentStageIndex.value ||
        (!isLastRevealedStage && take === st.logs.length)

      groups.push({
        name: st.name,
        label: st.label,
        status: stageDone ? 'done' : 'active',
        items: st.logs.slice(0, take).map((text, idx) => {
          const isCurrent = running.value && isLastRevealedStage && idx === take - 1
          return {
            text,
            isCurrent,
            isDone: !isCurrent,
          }
        }),
      })
    }
    return groups
  })

  function computeTargetRevealed(): number {
    let allowed = 0
    stages.value.forEach((st, sIdx) => {
      if (sIdx < currentStageIndex.value) {
        allowed += st.logs.length
      } else if (sIdx === currentStageIndex.value) {
        const stageElapsed = Math.max(0, elapsed.value - sIdx * 14)
        const count = Math.min(st.logs.length, Math.max(1, Math.floor(stageElapsed / 4) + 1))
        allowed += count
      }
    })
    return allowed
  }

  function advanceTimeline(): void {
    const allowed = computeTargetRevealed()
    if (allowed > revealedCount.value) {
      revealedCount.value += 1
      scrollToBottom()
    }
  }

  function scrollToBottom(): void {
    void nextTick(() => {
      if (timelineBodyRef.value) {
        timelineBodyRef.value.scrollTop = timelineBodyRef.value.scrollHeight
      }
    })
  }

  function toggleCollapse(): void {
    collapsed.value = !collapsed.value
    if (!collapsed.value) {
      scrollToBottom()
    }
  }

  watch(
    running,
    (val, oldVal) => {
      if (val) {
        hasCompleted.value = false
        collapsed.value = false
        revealedCount.value = 0
        advanceTimeline()
        if (!typeInterval) {
          typeInterval = setInterval(advanceTimeline, 1800)
        }
      } else if (oldVal) {
        hasCompleted.value = true
        finalDuration.value = elapsed.value
        if (typeInterval) {
          clearInterval(typeInterval)
          typeInterval = null
        }
        revealedCount.value = totalLogsCount.value
        scrollToBottom()

        if (defaultCollapsedAfterDone.value) {
          setTimeout(() => {
            collapsed.value = true
          }, 1500)
        }
      }
    },
    { immediate: true },
  )

  watch(elapsed, () => {
    if (running.value) {
      advanceTimeline()
    }
  })

  onMounted(() => {
    if (running.value) {
      advanceTimeline()
      typeInterval = setInterval(advanceTimeline, 1800)
    }
  })

  onUnmounted(() => {
    if (typeInterval) {
      clearInterval(typeInterval)
      typeInterval = null
    }
  })

  return {
    currentPreset,
    stages,
    totalLogsCount,
    currentStageIndex,
    revealedCount,
    visibleGroups,
    collapsed,
    hasCompleted,
    finalDuration,
    timelineBodyRef,
    advanceTimeline,
    scrollToBottom,
    toggleCollapse,
  }
}
