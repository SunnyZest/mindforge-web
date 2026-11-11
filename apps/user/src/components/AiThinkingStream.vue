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

/* ---------- 各业务场景内置的思维链阶段与推理日志 ---------- */

const PRESET_STAGES: Record<Exclude<ThinkingMode, 'custom'>, { title: string; sub: string; stages: ThinkingStage[] }> = {
  optimize: {
    title: 'AI 深度简历打磨中 (Deep Thinking)',
    sub: '基于 DeepSeek-V3 / Qwen 双核大模型，对标官方智库行业标杆进行全景推理...',
    stages: [
      {
        name: 'PARSE',
        label: '段落结构语义解构',
        logs: [
          '装载简历文本，识别基本信息与核心工作、项目经历段落...',
          '提取核心技术栈词条，建立候选人技能拓扑图谱...',
          '依据 STAR 原则对经历进行四要素解构（情境/任务/行动/结果）...',
        ],
      },
      {
        name: 'AUDIT',
        label: '量化指标与事实溯源',
        logs: [
          '扫描经历中的业务产出数据，排查模糊及无量化支撑的空泛表述...',
          '比对全站官方智库百万级高分简历表达库，锚定资深工程师标准...',
          '识别出多处“表达缺口”与“待补事实”（缺少真实性能与吞吐指标）...',
        ],
      },
      {
        name: 'REWRITE',
        label: '行业标杆精修改写',
        logs: [
          '启动语义精修：将泛化被动动词替换为高权重行动指令（主导/重构/攻坚）...',
          '构建改写对比方案：量化“响应时间从 350ms 压降至 45ms，P99 降低 60%”...',
          '严格进行事实核验（Anti-Hallucination），杜绝无依据虚构...',
        ],
      },
      {
        name: 'REPORT',
        label: '生成诊断与采纳方案',
        logs: [
          '综合多维能力评价，计算参考分并提炼简历核心优势与亮点...',
          '封装支持一键采纳的逐条改写建议清单与 PDF 排版建议...',
          '最终推理完成，正在渲染诊断面板与改写卡片...',
        ],
      },
    ],
  },
  match: {
    title: 'AI 岗位匹配度深度推演中 (Deep Thinking)',
    sub: '对照目标 JD 逐条进行硬性门槛排查与高维语义对齐，严防错判漏判...',
    stages: [
      {
        name: 'JD_MODEL',
        label: 'JD 核心画像建模',
        logs: [
          '扫描目标职位 JD，提炼核心技术栈、职责画像与硬性资格门槛...',
          '构建胜任力评估矩阵（权重：架构设计 40%、性能与治理 30%、工程素养 30%）...',
          '识别 JD 隐藏考核重点：微前端解耦、跨端工程化、线上稳定性保障...',
        ],
      },
      {
        name: 'ALIGN',
        label: '双核跨维深度对齐',
        logs: [
          '将候选人简历与 JD 逐条要求进行高维向量语义相似度比对...',
          '技能匹配度核验：核心技术契合度高，辅助技术栈覆盖充分...',
          '项目经验深度比对：评估候选人主导过的工程复杂度与岗位匹配程度...',
        ],
      },
      {
        name: 'GAP',
        label: '真实缺口与表达缺口排查',
        logs: [
          '排查“真实缺口”：甄别出简历中确实未涉足的技能或业务盲区...',
          '排查“表达缺口”：定位候选人有能力但未在简历中显性表达的经验...',
          '提取简历原文证据引用，标注佐证置信度与补充建议...',
        ],
      },
      {
        name: 'SCORE',
        label: '综合评分与投递策略',
        logs: [
          '加权计算五维综合契合度得分，平衡硬技能与软实力指标...',
          '输出五类结论清单（真实缺口/表达缺口/证据不足/待确认/已匹配）...',
          '装配投递行动指南，准备渲染匹配报告...',
        ],
      },
    ],
  },
  interview_generate: {
    title: 'AI 针对性定制考卷中 (Deep Thinking)',
    sub: '锚定简历经历与目标岗位交集，由浅入深构建压力追问体系...',
    stages: [
      {
        name: 'ANCHOR',
        label: '简历-JD 交集锚定',
        logs: [
          '深度交叉扫描候选人核心项目经历与目标 JD 考核重点...',
          '锁定命题主干：高并发架构设计、微服务治理、真实线上故障排查复盘...',
        ],
      },
      {
        name: 'RAG_RECALL',
        label: '官方智库真题召回',
        logs: [
          '基于私域官方知识图谱，检索召回对应职级的大厂真实面经试题...',
          '根据目标面试难度动态校准题型深度与追问分支...',
        ],
      },
      {
        name: 'LOGIC_CHAIN',
        label: '拟真追问链路生成',
        logs: [
          '构造深挖逻辑链条：从“原理剖析 ➔ 源码细节 ➔ 极限抗压 ➔ 容灾权衡”...',
          '加载资深技术面试官角色性格，准备针对性场景题...',
        ],
      },
      {
        name: 'PACKAGE',
        label: '考卷装载就绪',
        logs: [
          '装配题目集、五维打分标准基准与标准参考答案，环境就绪...',
        ],
      },
    ],
  },
  interview_report: {
    title: 'AI 全景面试复盘评估中 (Deep Thinking)',
    sub: '五维雷达模型深度打分，自动归集失分题并建立薄弱点攻克方案...',
    stages: [
      {
        name: 'SEMANTIC_EVAL',
        label: '逐题深度语义评分',
        logs: [
          '逐题剖析候选人答题文本，对比核心考点与关键词覆盖度...',
          '评估答案逻辑连贯性、条理性与实战工程经验展现度...',
        ],
      },
      {
        name: 'RADAR_WEIGHT',
        label: '五维能力雷达加权',
        logs: [
          '计算技术深度、工程规范、问题解决、逻辑表达、岗位契合度五大维度分值...',
          '生成能力雷达图坐标与各维度综合评语...',
        ],
      },
      {
        name: 'MISTAKE_BOOK',
        label: '失分题归集与错题建档',
        logs: [
          '排查低于 80 分的作答题目，提炼薄弱点并归集入错题本...',
          '针对错题生成权威标准解答，规划单题针对性重练刷分链路...',
        ],
      },
      {
        name: 'SUMMARY',
        label: '全景复盘报告封装',
        logs: [
          '整合总结建议、闪光点及后续备考策略，生成面试全景报告...',
        ],
      },
    ],
  },
}

/* ---------- 计算当前场景配置 ---------- */

const currentPreset = computed(() => {
  if (props.mode === 'custom') {
    return {
      title: props.title || 'AI 深度推理中 (Deep Thinking)',
      sub: props.subTitle || '正在进行全链路多维度智能推理演算...',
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

/* ---------- 动态计算当前活跃阶段与流式日志 ---------- */

/** 每个阶段根据 elapsed 动态推进（平均分配在 0~60s 之间） */
const currentStageIndex = computed(() => {
  if (!props.running && hasCompleted.value) {
    return stages.value.length - 1
  }
  const stageCount = stages.value.length
  if (stageCount === 0) return 0
  // 每阶段约 14 秒
  const idx = Math.min(stageCount - 1, Math.floor(props.elapsed / 14))
  return idx
})

/** 已流出的日志条目集合 */
interface LogLine {
  id: number
  prefix: string
  content: string
  tag: string
  isCurrent: boolean
}

const displayedLogs = ref<LogLine[]>([])
const terminalBodyRef = ref<HTMLDivElement | null>(null)
const collapsed = ref(false)
const hasCompleted = ref(false)
const finalDuration = ref(0)

let logCounter = 0
let typeInterval: ReturnType<typeof setInterval> | null = null

function appendNextLog(): void {
  const currentStage = stages.value[currentStageIndex.value]
  if (!currentStage) return

  // 计算当前应该出现的日志
  const allLogsSoFar: { tag: string; text: string }[] = []
  stages.value.forEach((st, sIdx) => {
    if (sIdx < currentStageIndex.value) {
      st.logs.forEach((log) => allLogsSoFar.push({ tag: st.name, text: log }))
    } else if (sIdx === currentStageIndex.value) {
      // 当前阶段根据在该阶段内的秒数决定吐出几条
      const stageElapsed = props.elapsed - sIdx * 14
      const count = Math.min(st.logs.length, Math.max(1, Math.floor(stageElapsed / 4) + 1))
      for (let i = 0; i < count; i++) {
        allLogsSoFar.push({ tag: st.name, text: st.logs[i] })
      }
    }
  })

  // 如果有新日志，追加并滚动
  if (allLogsSoFar.length > displayedLogs.value.length) {
    const nextIdx = displayedLogs.value.length
    const nextItem = allLogsSoFar[nextIdx]
    if (nextItem) {
      displayedLogs.value.forEach((l) => (l.isCurrent = false))
      displayedLogs.value.push({
        id: ++logCounter,
        prefix: `> [${nextItem.tag}]`,
        content: nextItem.text,
        tag: nextItem.tag,
        isCurrent: true,
      })
      scrollToBottom()
    }
  }
}

function scrollToBottom(): void {
  void nextTick(() => {
    if (terminalBodyRef.value) {
      terminalBodyRef.value.scrollTop = terminalBodyRef.value.scrollHeight
    }
  })
}

/* ---------- 监听运行状态与时钟 ---------- */

watch(
  () => props.running,
  (val, oldVal) => {
    if (val) {
      // 任务重新开始
      hasCompleted.value = false
      collapsed.value = false
      displayedLogs.value = []
      logCounter = 0
      appendNextLog()
      if (!typeInterval) {
        typeInterval = setInterval(appendNextLog, 1800)
      }
    } else if (oldVal) {
      // 任务刚结束
      hasCompleted.value = true
      finalDuration.value = props.elapsed
      if (typeInterval) {
        clearInterval(typeInterval)
        typeInterval = null
      }
      // 补齐所有日志
      stages.value.forEach((st) => {
        st.logs.forEach((log) => {
          if (!displayedLogs.value.some((l) => l.content === log)) {
            displayedLogs.value.push({
              id: ++logCounter,
              prefix: `> [${st.name}]`,
              content: log,
              tag: st.name,
              isCurrent: false,
            })
          }
        })
      })
      scrollToBottom()

      if (props.defaultCollapsedAfterDone) {
        // 完成后短暂停留 1.5 秒让用户看到全部完成，再平滑折叠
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
      appendNextLog()
    }
  },
)

onMounted(() => {
  if (props.running) {
    appendNextLog()
    typeInterval = setInterval(appendNextLog, 1800)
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
    <!-- ---------- 1. 运行中 或 未折叠状态：完整展示思考链与控制台 ---------- -->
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
                  实时推演中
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
              <span>折叠</span>
              <el-icon><ArrowDown /></el-icon>
            </button>
          </div>
        </header>

        <!-- 4 阶段步骤状态链 -->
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

            <!-- 节点间连接横线 -->
            <div v-if="idx < stages.length - 1" class="stage-line" />
          </div>
        </div>

        <!-- 流式打字机推理终端控制台 -->
        <div class="cot-terminal">
          <div class="terminal-head">
            <div class="terminal-dots">
              <span class="dot dot--red" />
              <span class="dot dot--yellow" />
              <span class="dot dot--green" />
            </div>
            <span class="terminal-caption">CHAIN-OF-THOUGHT INFERENCE ENGINE</span>
            <span class="terminal-model-tag">DeepSeek-V3 / Qwen Dual-Core</span>
          </div>

          <div ref="terminalBodyRef" class="terminal-body">
            <div v-for="log in displayedLogs" :key="log.id" class="log-row">
              <span class="log-prefix">{{ log.prefix }}</span>
              <span class="log-content">{{ log.content }}</span>
              <span v-if="log.isCurrent && running" class="cursor-blink">▋</span>
            </div>
            <div v-if="running && displayedLogs.length === 0" class="log-row log-row--init">
              <span class="log-prefix">> [SYSTEM]</span>
              <span class="log-content">正在唤醒双核推理引擎，初始化认知上下文...</span>
              <span class="cursor-blink">▋</span>
            </div>
          </div>
        </div>
      </div>
    </transition>

    <!-- ---------- 2. 任务已完成且已折叠态：优雅的小巧胶囊条 ---------- -->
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
              已完成 AI 深度思考推理
              <span class="collapsed-time">（共耗时 {{ finalDuration }} 秒）</span>
            </span>
            <span class="collapsed-tip">包含 {{ stages.length }} 阶段推演与事实核验细节</span>
          </div>
        </div>

        <div class="collapsed-right">
          <span class="action-text">展开思考链详情</span>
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
  background: color-mix(in srgb, var(--mf-glass-card) 92%, #5856d6 8%);
  box-shadow: 0 8px 30px rgb(0 0 0 / 12%);
  backdrop-filter: blur(12px);
  position: relative;
  overflow: hidden;
}

/* 顶部流光氛围线 */
.cot-panel::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, #007aff, #af52de, #ff9500, #34c759);
  opacity: 0.8;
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
  min-width: 280px;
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
  box-shadow: 0 0 16px rgb(175 82 222 / 40%);
  animation: pulse-glow 2.5s infinite ease-in-out;
}

.cot-badge-pulse--done {
  background: linear-gradient(135deg, #34c759, #30b0c7);
  box-shadow: 0 0 16px rgb(52 199 89 / 40%);
  animation: none;
}

@keyframes pulse-glow {
  0%, 100% {
    transform: scale(1);
    box-shadow: 0 0 14px rgb(175 82 222 / 30%);
  }
  50% {
    transform: scale(1.05);
    box-shadow: 0 0 22px rgb(175 82 222 / 65%);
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
  color: #af52de;
  background: rgb(175 82 222 / 12%);
  border: 1px solid rgb(175 82 222 / 24%);
}

.status-pill--done {
  color: var(--mf-success-text);
  background: var(--mf-success-subtle);
}

.dot-live {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #af52de;
  box-shadow: 0 0 8px #af52de;
  animation: blink 1.2s infinite ease-in-out;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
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
  font-family: var(--mf-font-mono, monospace);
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

/* 4 阶段步骤条 */
.cot-stages-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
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
  background: #af52de;
  color: #fff;
  border-color: #af52de;
  box-shadow: 0 0 10px rgb(175 82 222 / 50%);
}

.node-icon--spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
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

/* 控制台 Terminal */
.cot-terminal {
  display: flex;
  flex-direction: column;
  border-radius: var(--mf-radius-md);
  border: 1px solid rgb(255 255 255 / 10%);
  background: rgba(15, 17, 23, 0.94);
  box-shadow: inset 0 2px 8px rgb(0 0 0 / 40%);
  overflow: hidden;
  font-family: var(--mf-font-mono, 'JetBrains Mono', 'Fira Code', monospace);
}

.terminal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: rgb(255 255 255 / 5%);
  border-bottom: 1px solid rgb(255 255 255 / 8%);
  font-size: 11px;
}

.terminal-dots {
  display: flex;
  gap: 6px;
}

.dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
}

.dot--red { background: #ff5f56; }
.dot--yellow { background: #ffbd2e; }
.dot--green { background: #27c93f; }

.terminal-caption {
  color: rgba(255, 255, 255, 0.45);
  letter-spacing: 0.08em;
  font-size: 10px;
}

.terminal-model-tag {
  color: #38bdf8;
  font-size: 10px;
  background: rgba(56, 189, 248, 0.12);
  padding: 1px 8px;
  border-radius: var(--mf-radius-pill);
}

.terminal-body {
  padding: 12px 14px;
  max-height: 160px;
  min-height: 110px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
  scrollbar-width: thin;
}

.log-row {
  display: flex;
  gap: 8px;
  align-items: baseline;
  font-size: 12px;
  line-height: 1.5;
  color: #e2e8f0;
}

.log-prefix {
  color: #a855f7;
  font-weight: 600;
  flex: none;
}

.log-content {
  color: #cbd5e1;
  word-break: break-all;
}

.log-row--init .log-prefix {
  color: #06b6d4;
}

.cursor-blink {
  color: #38bdf8;
  font-weight: bold;
  animation: blink 0.8s infinite;
  margin-left: 2px;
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
  transition: transform var(--mf-duration-fast) var(--mf-ease-spring),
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
  font-family: var(--mf-font-mono, monospace);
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
</style>
