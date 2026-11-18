<script setup lang="ts">
import {
  ArrowDown,
  ArrowRight,
  Check,
  Cpu,
  Loading,
  MagicStick,
} from '@element-plus/icons-vue'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'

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

const props = withDefaults(
  defineProps<{
    running: boolean
    elapsed: number
    mode?: ThinkingMode
    title?: string
    subTitle?: string
    customStages?: ThinkingStage[]
    /** 任务完成后是否默认折叠思考链 */
    defaultCollapsedAfterDone?: boolean
    /** 是否在完成后仍保留思考链展开查看入口 */
    showCompletedSummary?: boolean
  }>(),
  {
    mode: 'optimize',
    title: '',
    subTitle: '',
    customStages: undefined,
    defaultCollapsedAfterDone: true,
    showCompletedSummary: true,
  },
)

/* ---------- 各业务场景内置的思维链阶段与推理步骤 ---------- */

const PRESET_STAGES: Record<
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

/* ---------- 计算当前场景配置 ---------- */

const currentPreset = computed(() => {
  if (props.mode === 'custom') {
    return {
      title: props.title || 'AI 深度推理中',
      sub: props.subTitle || '由 MindForge 推理引擎驱动，正在进行多维度智能分析…',
      stages: props.customStages || [],
    }
  }
  const preset = PRESET_STAGES[props.mode]
  return {
    title: props.title || preset.title,
    sub: props.subTitle || preset.sub,
    stages: preset.stages,
  }
})

const stages = computed(() => currentPreset.value.stages)
const totalLogsCount = computed(() => stages.value.reduce((acc, s) => acc + s.logs.length, 0))

/* ---------- 动态计算当前活跃阶段与分组时间轴 ---------- */

/** 每个阶段根据 elapsed 动态推进（每阶段约 14 秒） */
const currentStageIndex = computed(() => {
  if (!props.running && hasCompleted.value) {
    return Math.max(0, stages.value.length - 1)
  }
  const stageCount = stages.value.length
  if (stageCount === 0) return 0
  return Math.min(stageCount - 1, Math.floor(props.elapsed / 14))
})

interface StageGroupView {
  name: string
  label: string
  status: 'done' | 'active'
  items: { text: string; isCurrent: boolean; isDone: boolean }[]
}

const revealedCount = ref(0)
const timelineBodyRef = ref<HTMLDivElement | null>(null)
const collapsed = ref(false)
const hasCompleted = ref(false)
const finalDuration = ref(0)

let typeInterval: ReturnType<typeof setInterval> | null = null

/** 按阶段分组后的可视化思考时间轴（同阶段只展示一次中文标题） */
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
      (!props.running && hasCompleted.value) ||
      sIdx < currentStageIndex.value ||
      (!isLastRevealedStage && take === st.logs.length)

    groups.push({
      name: st.name,
      label: st.label,
      status: stageDone ? 'done' : 'active',
      items: st.logs.slice(0, take).map((text, idx) => {
        const isCurrent = props.running && isLastRevealedStage && idx === take - 1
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
      const stageElapsed = Math.max(0, props.elapsed - sIdx * 14)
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

/* ---------- 监听运行状态与时钟 ---------- */

watch(
  () => props.running,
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
      finalDuration.value = props.elapsed
      if (typeInterval) {
        clearInterval(typeInterval)
        typeInterval = null
      }
      revealedCount.value = totalLogsCount.value
      scrollToBottom()

      if (props.defaultCollapsedAfterDone) {
        setTimeout(() => {
          collapsed.value = true
        }, 1500)
      }
    }
  },
  { immediate: true },
)

watch(
  () => props.elapsed,
  () => {
    if (props.running) {
      advanceTimeline()
    }
  },
)

onMounted(() => {
  if (props.running) {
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

function toggleCollapse(): void {
  collapsed.value = !collapsed.value
  if (!collapsed.value) {
    scrollToBottom()
  }
}
</script>

<template>
  <div class="cot-wrapper">
    <!-- ---------- 1. 运行中 或 未折叠状态：完整展示思考链 ---------- -->
    <transition name="cot-expand">
      <div v-if="running || (!collapsed && hasCompleted)" class="cot-panel mf-glass-card">
        <!-- 思考链头部 -->
        <header class="cot-head">
          <div class="cot-head__left">
            <div class="cot-badge-pulse" :class="{ 'cot-badge-pulse--done': !running && hasCompleted }">
              <el-icon class="pulse-icon">
                <MagicStick v-if="running" />
                <Check v-else />
              </el-icon>
            </div>
            <div class="cot-head__title-group">
              <div class="title-row">
                <h4 class="cot-title">{{ currentPreset.title }}</h4>
                <span v-if="running" class="status-pill status-pill--thinking">
                  <span class="dot-live" />
                  思考推演中
                </span>
                <span v-else-if="hasCompleted" class="status-pill status-pill--done">
                  已完成推理
                </span>
              </div>
              <p class="cot-sub">{{ currentPreset.sub }}</p>
            </div>
          </div>

          <div class="cot-head__right">
            <div class="timer-badge">
              <el-icon class="timer-icon"><Cpu /></el-icon>
              <span>{{ running ? `已思考 ${elapsed}s` : `用时 ${finalDuration}s` }}</span>
            </div>
            <button
              v-if="!running && hasCompleted"
              type="button"
              class="collapse-btn"
              title="折叠思考过程"
              @click="toggleCollapse"
            >
              <span>收起</span>
              <el-icon><ArrowDown /></el-icon>
            </button>
          </div>
        </header>

        <!-- 4 阶段顶部进度条 -->
        <div class="cot-stages-bar">
          <div
            v-for="(st, idx) in stages"
            :key="st.name"
            class="stage-node"
            :class="{
              'stage-node--done': idx < currentStageIndex || (!running && hasCompleted),
              'stage-node--active': running && idx === currentStageIndex,
              'stage-node--pending': running && idx > currentStageIndex,
            }"
          >
            <div class="node-indicator">
              <el-icon v-if="idx < currentStageIndex || (!running && hasCompleted)" class="node-icon">
                <Check />
              </el-icon>
              <el-icon v-else-if="running && idx === currentStageIndex" class="node-icon node-icon--spin">
                <Loading />
              </el-icon>
              <span v-else class="node-idx">{{ idx + 1 }}</span>
            </div>

            <div class="node-text">
              <span class="node-label">{{ st.label }}</span>
            </div>

            <div v-if="idx < stages.length - 1" class="stage-line" />
          </div>
        </div>

        <!-- 浅色液态玻璃 · 阶段分组思考时间轴（Claude / DeepSeek 风格） -->
        <div class="thought-card">
          <div class="thought-card__head">
            <div class="thought-card__label">
              <span class="thought-dot" :class="{ 'thought-dot--done': !running && hasCompleted }" />
              <span>思考过程</span>
            </div>
            <span class="engine-pill">MindForge AI Engine</span>
          </div>

          <div ref="timelineBodyRef" class="thought-timeline">
            <div
              v-for="(group, gIdx) in visibleGroups"
              :key="group.name"
              class="tl-group"
              :class="{ 'tl-group--active': group.status === 'active' }"
            >
              <!-- 左侧时间轴轨道 -->
              <div class="tl-rail">
                <span class="tl-node" :class="`tl-node--${group.status}`">
                  <el-icon v-if="group.status === 'done'" class="tl-node__check"><Check /></el-icon>
                  <span v-else class="tl-node__pulse" />
                </span>
                <span v-if="gIdx < visibleGroups.length - 1" class="tl-line" />
              </div>

              <!-- 右侧阶段标题 + 子推理步骤 -->
              <div class="tl-content">
                <div class="tl-head">
                  <span class="tl-stage-title">{{ group.label }}</span>
                  <span class="tl-stage-state" :class="`tl-stage-state--${group.status}`">
                    {{ group.status === 'done' ? '已完成' : '推理中' }}
                  </span>
                </div>

                <ul class="tl-steps">
                  <li
                    v-for="(item, iIdx) in group.items"
                    :key="`${group.name}-${iIdx}`"
                    class="tl-step"
                    :class="{ 'tl-step--current': item.isCurrent }"
                  >
                    <span class="tl-step__bullet" />
                    <span class="tl-step__text">{{ item.text }}</span>
                    <span v-if="item.isCurrent" class="tl-cursor" aria-hidden="true" />
                  </li>
                </ul>
              </div>
            </div>

            <!-- 初始化首帧 -->
            <div v-if="running && visibleGroups.length === 0" class="tl-init">
              <el-icon class="is-loading"><Loading /></el-icon>
              <span>正在初始化认知上下文，准备进入推理阶段…</span>
            </div>
          </div>
        </div>
      </div>
    </transition>

    <!-- ---------- 2. 任务已完成且已折叠态：小巧胶囊条 ---------- -->
    <transition name="cot-collapse">
      <div
        v-if="!running && hasCompleted && collapsed && showCompletedSummary"
        class="cot-collapsed-bar mf-glass-card-interactive"
        @click="toggleCollapse"
      >
        <div class="collapsed-left">
          <div class="cot-badge-pulse cot-badge-pulse--done">
            <el-icon><Check /></el-icon>
          </div>
          <div class="collapsed-info">
            <span class="collapsed-title">
              已完成深度思考推理
              <span class="collapsed-time">（用时 {{ finalDuration }} 秒）</span>
            </span>
            <span class="collapsed-tip">包含 {{ stages.length }} 个阶段推演与事实核验过程</span>
          </div>
        </div>

        <div class="collapsed-right">
          <span class="action-text">展开思考过程</span>
          <el-icon class="arrow-icon"><ArrowRight /></el-icon>
        </div>
      </div>
    </transition>
  </div>
</template>

<style scoped>
.cot-wrapper {
  width: 100%;
  margin: var(--mf-space-3) 0 var(--mf-space-5);
}

/* 完整卡片容器 */
.cot-panel {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-4);
  padding: 20px 24px;
  border-radius: var(--mf-radius-xl);
  border: 1px solid var(--mf-glass-border-soft);
  background: color-mix(in srgb, var(--mf-glass-card) 94%, var(--mf-primary) 6%);
  box-shadow: 0 8px 28px rgb(0 0 0 / 8%);
  backdrop-filter: blur(12px);
  position: relative;
  overflow: hidden;
}

/* 顶部细流光线 */
.cot-panel::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, #007aff, #af52de, #34c759);
  opacity: 0.75;
}

/* 头部 */
.cot-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--mf-space-4);
  flex-wrap: wrap;
}

.cot-head__left {
  display: flex;
  gap: 14px;
  align-items: center;
  flex: 1;
  min-width: 260px;
}

.cot-badge-pulse {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: var(--mf-radius-md);
  background: linear-gradient(135deg, #af52de, #5856d6);
  color: #fff;
  font-size: 18px;
  box-shadow: 0 0 14px rgb(175 82 222 / 34%);
  animation: pulse-glow 2.5s infinite ease-in-out;
}

.cot-badge-pulse--done {
  background: linear-gradient(135deg, #34c759, #30b0c7);
  box-shadow: 0 0 12px rgb(52 199 89 / 32%);
  animation: none;
}

@keyframes pulse-glow {
  0%,
  100% {
    transform: scale(1);
    box-shadow: 0 0 12px rgb(175 82 222 / 26%);
  }
  50% {
    transform: scale(1.04);
    box-shadow: 0 0 20px rgb(175 82 222 / 52%);
  }
}

.cot-head__title-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.title-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.cot-title {
  margin: 0;
  font-size: var(--mf-font-md);
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--mf-text-primary);
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 10px;
  font-size: 11px;
  font-weight: 500;
  border-radius: var(--mf-radius-pill);
}

.status-pill--thinking {
  color: #8b5cf6;
  background: rgb(139 92 246 / 12%);
  border: 1px solid rgb(139 92 246 / 24%);
}

.status-pill--done {
  color: var(--mf-success-text);
  background: var(--mf-success-subtle);
}

.dot-live {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #8b5cf6;
  box-shadow: 0 0 8px #8b5cf6;
  animation: blink 1.2s infinite ease-in-out;
}

@keyframes blink {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.3;
  }
}

.cot-sub {
  margin: 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.cot-head__right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.timer-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  font-size: 12px;
  font-weight: 600;
  font-family: var(--mf-font-mono, ui-monospace, monospace);
  color: var(--mf-primary-text);
  background: var(--mf-glass-tint-strong);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-pill);
}

.collapse-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  font-size: 11px;
  color: var(--mf-text-secondary);
  background: transparent;
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-pill);
  cursor: pointer;
  transition: all var(--mf-duration-fast) var(--mf-ease-out);
}

.collapse-btn:hover {
  background: var(--mf-glass-tint);
  color: var(--mf-text-primary);
}

/* 4 阶段顶部步骤条 */
.cot-stages-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: var(--mf-glass-tint);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-lg);
  gap: 12px;
  overflow-x: auto;
}

.stage-node {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  position: relative;
  min-width: 140px;
}

.node-indicator {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  font-size: 12px;
  font-weight: 700;
  flex: none;
  background: var(--mf-bg-subtle);
  color: var(--mf-text-tertiary);
  border: 1px solid var(--mf-glass-border-soft);
  transition: all var(--mf-duration-normal) var(--mf-ease-spring);
}

.stage-node--done .node-indicator {
  background: var(--mf-success);
  color: #fff;
  border-color: var(--mf-success);
}

.stage-node--active .node-indicator {
  background: #8b5cf6;
  color: #fff;
  border-color: #8b5cf6;
  box-shadow: 0 0 10px rgb(139 92 246 / 45%);
}

.node-icon--spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.node-text {
  font-size: 12px;
  font-weight: 500;
  color: var(--mf-text-tertiary);
  white-space: nowrap;
}

.stage-node--done .node-text {
  color: var(--mf-text-secondary);
}

.stage-node--active .node-text {
  color: var(--mf-text-primary);
  font-weight: 600;
}

.stage-line {
  flex: 1;
  height: 2px;
  background: var(--mf-glass-border-soft);
  margin: 0 8px;
  transition: background var(--mf-duration-normal) var(--mf-ease-out);
}

.stage-node--done .stage-line {
  background: var(--mf-success);
}

/* ---------- 浅色液态玻璃 · 阶段分组时间轴（Claude / DeepSeek 风格） ---------- */
.thought-card {
  display: flex;
  flex-direction: column;
  border-radius: var(--mf-radius-lg);
  border: 1px solid var(--mf-glass-border-soft);
  background: color-mix(in srgb, var(--mf-bg-surface) 84%, transparent);
  overflow: hidden;
}

.thought-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 9px 14px;
  background: var(--mf-glass-tint);
  border-bottom: 1px solid var(--mf-glass-border-soft);
}

.thought-card__label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 600;
  color: var(--mf-text-secondary);
}

.thought-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #8b5cf6;
  box-shadow: 0 0 0 3px rgb(139 92 246 / 18%);
  animation: blink 1.4s infinite ease-in-out;
}

.thought-dot--done {
  background: var(--mf-success);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--mf-success) 20%, transparent);
  animation: none;
}

.engine-pill {
  padding: 2px 10px;
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.01em;
  color: var(--mf-primary-text);
  background: var(--mf-primary-subtle);
  border: 1px solid color-mix(in srgb, var(--mf-primary) 22%, transparent);
  border-radius: var(--mf-radius-pill);
}

.thought-timeline {
  padding: 14px 16px;
  max-height: 220px;
  min-height: 112px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  scrollbar-width: thin;
}

.tl-group {
  display: grid;
  grid-template-columns: 20px 1fr;
  gap: 10px;
}

.tl-rail {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 2px;
}

.tl-node {
  display: grid;
  place-items: center;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  flex: none;
}

.tl-node--done {
  background: var(--mf-success-subtle);
  color: var(--mf-success-text);
  border: 1px solid color-mix(in srgb, var(--mf-success) 38%, transparent);
}

.tl-node__check {
  font-size: 10px;
}

.tl-node--active {
  background: rgb(139 92 246 / 14%);
  border: 1px solid rgb(139 92 246 / 45%);
}

.tl-node__pulse {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #8b5cf6;
  animation: blink 1.1s infinite ease-in-out;
}

.tl-line {
  width: 1.5px;
  flex: 1;
  min-height: 14px;
  margin: 4px 0;
  background: var(--mf-glass-border-soft);
}

.tl-content {
  padding-bottom: 12px;
  min-width: 0;
}

.tl-group:last-child .tl-content {
  padding-bottom: 2px;
}

.tl-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.tl-stage-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--mf-text-primary);
}

.tl-stage-state {
  padding: 0 7px;
  font-size: 11px;
  line-height: 18px;
  border-radius: var(--mf-radius-pill);
}

.tl-stage-state--done {
  color: var(--mf-success-text);
  background: var(--mf-success-subtle);
}

.tl-stage-state--active {
  color: #8b5cf6;
  background: rgb(139 92 246 / 12%);
}

.tl-steps {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.tl-step {
  display: flex;
  align-items: baseline;
  gap: 8px;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--mf-text-secondary);
}

.tl-step--current {
  color: var(--mf-text-primary);
  font-weight: 500;
}

.tl-step__bullet {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  flex: none;
  transform: translateY(-2px);
  background: var(--mf-text-tertiary);
  opacity: 0.7;
}

.tl-step--current .tl-step__bullet {
  background: #8b5cf6;
  opacity: 1;
}

.tl-step__text {
  overflow-wrap: anywhere;
}

.tl-cursor {
  display: inline-block;
  width: 2px;
  height: 12px;
  margin-left: 2px;
  border-radius: 1px;
  vertical-align: -1px;
  background: #8b5cf6;
  animation: blink 0.9s step-end infinite;
}

.tl-init {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  color: var(--mf-text-tertiary);
}

/* 折叠态胶囊卡片 */
.cot-collapsed-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 18px;
  border-radius: var(--mf-radius-lg);
  border: 1px solid var(--mf-glass-border-soft);
  background: color-mix(in srgb, var(--mf-glass-card) 95%, #34c759 5%);
  cursor: pointer;
  transition:
    transform var(--mf-duration-fast) var(--mf-ease-spring),
    box-shadow var(--mf-duration-fast) var(--mf-ease-out);
}

.cot-collapsed-bar:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 18px rgb(0 0 0 / 8%);
}

.collapsed-left {
  display: flex;
  gap: 12px;
  align-items: center;
}

.collapsed-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.collapsed-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--mf-text-primary);
}

.collapsed-time {
  font-weight: 500;
  color: var(--mf-success-text);
  font-family: var(--mf-font-mono, ui-monospace, monospace);
}

.collapsed-tip {
  font-size: 11px;
  color: var(--mf-text-tertiary);
}

.collapsed-right {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 500;
  color: var(--mf-primary-text);
}

.arrow-icon {
  transition: transform var(--mf-duration-fast) var(--mf-ease-spring);
}

.cot-collapsed-bar:hover .arrow-icon {
  transform: translateX(4px);
}

/* 动效 */
.cot-expand-enter-active,
.cot-expand-leave-active,
.cot-collapse-enter-active,
.cot-collapse-leave-active {
  transition: all var(--mf-duration-normal) var(--mf-ease-out);
}

.cot-expand-enter-from,
.cot-expand-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

.cot-collapse-enter-from,
.cot-collapse-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

@media (prefers-reduced-motion: reduce) {
  .cot-badge-pulse,
  .dot-live,
  .thought-dot,
  .tl-node__pulse,
  .tl-cursor,
  .node-icon--spin {
    animation: none;
  }
}
</style>
