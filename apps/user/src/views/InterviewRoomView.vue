<script setup lang="ts">
import { Back, MagicStick, VideoPlay, Promotion, Check, Delete } from '@element-plus/icons-vue'
/**
 * echarts **按需引入**。
 *
 * ★ 不要改回 `import * as echarts from 'echarts'`：那样会把整个 echarts 打进来，
 *   这一个页面的 chunk 就有 1.1MB（占用户端 dist 的 44%）。按需引入后只编入
 *   RadarChart + CanvasRenderer，约 300KB。
 * ★ `graphic`（LinearGradient 用）在 `echarts/core` 里，不需要单独引。
 */
import * as echarts from 'echarts/core'
import { RadarChart } from 'echarts/charts'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([RadarChart, CanvasRenderer])
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import {
  BizError,
  formatDateTime,
  getGlassTooltipOption,
  type InterviewDetailVO,
  type InterviewReportVO,
} from '@mindforge/shared'

import { interviewApi } from '@/api/interview'
import AiThinkingStream from '@/components/AiThinkingStream.vue'
import InterviewAnalysisView from '@/features/interview/components/InterviewAnalysisView.vue'
import { useSlowTask } from '@/composables/useSlowTask'
import { useThemeStore } from '@/stores/theme'
import { renderMarkdown } from '@/utils/markdown'

const theme = useThemeStore()

const route = useRoute()
const router = useRouter()

const id = computed(() => String(route.params.id))

const loading = ref(false)
const detail = ref<InterviewDetailVO | null>(null)
const report = ref<InterviewReportVO | null>(null)

/** 当前正在作答的题目下标 */
const cursor = ref(0)
const answerText = ref('')
/** 三个慢接口各自一个秒表 —— 它们不会同时跑，但状态要分开才看得清是哪个在等 */
const generateTask = useSlowTask()
const answerTask = useSlowTask()
const finishTask = useSlowTask()

const TYPE_TEXT: Record<string, string> = {
  TECHNICAL: '技术面',
  BEHAVIORAL: '行为面',
  MIXED: '综合面',
}
const QT_TEXT: Record<string, string> = {
  TECHNICAL: '技术',
  BEHAVIORAL: '行为',
  SITUATIONAL: '情景',
}
const DIFF_TEXT: Record<string, string> = { EASY: '简单', MEDIUM: '中等', HARD: '困难' }

const questions = computed(() => detail.value?.questions ?? [])
const current = computed(() => questions.value[cursor.value] ?? null)
const answeredCount = computed(() => questions.value.filter((q) => q.answered).length)
const allAnswered = computed(
  () => questions.value.length > 0 && answeredCount.value === questions.value.length,
)

/** 阶段：决定页面显示哪一块 */
const stage = computed(() => {
  const d = detail.value
  // ⚠️ 「还没加载完」和「加载失败了」必须分开。
  //    原来这里只返回 'loading'，而模板里没有 loading 分支 ——
  //    接口一旦失败（比如面试被删了、或 500），页面就是一片空白，
  //    用户完全不知道发生了什么。这是很典型的「正常操作碰不到就不管」的隐患。
  if (!d) return loading.value ? 'loading' : 'failed'
  if (d.status === 'FINISHED') return 'report'
  if (d.questions.length === 0) return 'empty'
  if (d.status === 'CREATED') return 'ready'
  return 'answering'
})

function fail(e: unknown, fallback: string): void {
  ElMessage.error(e instanceof BizError ? e.message : fallback)
}

async function load(): Promise<void> {
  loading.value = true
  try {
    detail.value = await interviewApi.detail(id.value)
    // 进来时定位到第一道没答的题 —— 续做的人不用自己翻
    const firstUnanswered = detail.value.questions.findIndex((q) => !q.answered)
    cursor.value = firstUnanswered >= 0 ? firstUnanswered : 0
    answerText.value = ''

    if (detail.value.status === 'FINISHED') await loadReport()
  } catch (e) {
    fail(e, '加载失败')
  } finally {
    loading.value = false
  }
}

async function loadReport(): Promise<void> {
  try {
    report.value = await interviewApi.report(id.value)
  } catch {
    // 报告还没生成好（或者失败）—— 不弹错，页面上给个「生成报告」的入口就行
    report.value = null
  }
}

// ---------- 五步流程 ----------
async function onGenerate(): Promise<void> {
  const res = await generateTask
    .run(() => interviewApi.generate(id.value))
    .catch((e) => {
      fail(e, '出题失败，可以重试（这个接口是幂等的）')
      return undefined
    })
  if (res) {
    detail.value = res
    ElMessage.success(`出了 ${res.questions.length} 道题`)
  }
}

async function onStart(): Promise<void> {
  try {
    detail.value = await interviewApi.start(id.value)
    cursor.value = 0
  } catch (e) {
    fail(e, '开始失败')
  }
}

async function onSubmitAnswer(): Promise<void> {
  if (!current.value) return
  if (!answerText.value.trim()) {
    ElMessage.warning('先写点内容再提交')
    return
  }

  const res = await answerTask
    .run(() =>
      interviewApi.answer(id.value, {
        questionId: current.value!.id,
        answer: answerText.value,
      }),
    )
    .catch((e) => {
      fail(e, '提交失败，答案没丢，可以再点一次')
      return undefined
    })
  if (!res) return

  // 把这一题标成已答（本地先更，省一次请求）
  const q = questions.value.find((x) => x.id === res.questionId)
  if (q) {
    q.answered = true
    q.score = res.score
    q.userAnswer = answerText.value
    q.aiAnalysis = res.analysis
  }
  if (detail.value) detail.value.answeredCount = res.answeredCount
}

async function onNext(): Promise<void> {
  answerText.value = ''

  if (cursor.value < questions.value.length - 1) {
    cursor.value += 1
    return
  }
  // 已经是最后一题 —— 提示去结束
  ElMessage.success('都答完了，点右上角「结束并生成报告」')
}

/** 点左侧题号切换 —— 已答的题可以回去看自己的回答和点评 */
function goTo(index: number): void {
  cursor.value = index
  answerText.value = ''
}

async function onFinish(): Promise<void> {
  try {
    await ElMessageBox.confirm('结束后就不能再改了，确认生成报告？', '结束面试', {
      type: 'warning',
      confirmButtonText: '结束并生成报告',
      cancelButtonText: '再检查一下',
    })
  } catch {
    return
  }

  const res = await finishTask
    .run(() => interviewApi.finish(id.value))
    .catch((e) => {
      fail(e, '生成报告失败')
      return undefined
    })
  if (!res) return

  report.value = res
  if (detail.value) detail.value.status = 'FINISHED'
  ElMessage.success('报告已生成')
}

async function onRemove(): Promise<void> {
  try {
    await ElMessageBox.confirm('确定删除这场面试？题目和报告会一起删掉。', '删除确认', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    })
  } catch {
    return
  }
  try {
    await interviewApi.remove(id.value)
    await router.replace({ name: 'interviews' })
  } catch (e) {
    fail(e, '删除失败')
  }
}

// 换面试时把所有临时状态清干净，否则会串上一场的内容
watch(id, () => {
  detail.value = null
  report.value = null
  cursor.value = 0
  answerText.value = ''
})

// ---------- 面试能力雷达图 ----------
const radarChartRef = ref<HTMLDivElement | null>(null)
let radarInstance: echarts.ECharts | null = null
let radarResizeObserver: ResizeObserver | null = null

/**
 * 雷达图的维度 —— 只收**后端真实给出**的分数。
 *
 * ⚠️ 这里曾经把「工程规范」算成 `(技术 + 问题解决) / 2`、把「岗位契合」直接塞
 *    `overallScore`，还给了 `?? 75 / ?? 80` 这种兜底值。结果是：图上五个角看起来
 *    都在被评估，实际上只有三个是模型给的，另外两个是前端编的，缺值时更是整张图
 *    都在编。用户会拿这张图判断自己哪块弱，编出来的维度会直接误导他。
 *
 *    现在的规矩：后端给几个就画几个；不够三个角画不出雷达，就不画图、说清楚为什么。
 */
const radarDims = computed(() => {
  const r = report.value
  if (!r) return [] as { name: string; value: number }[]
  const dims: { name: string; value: number }[] = []
  if (r.technicalScore != null) dims.push({ name: '技术深度', value: r.technicalScore })
  if (r.communicationScore != null) dims.push({ name: '沟通表达', value: r.communicationScore })
  if (r.problemSolvingScore != null) dims.push({ name: '问题解决', value: r.problemSolvingScore })
  if (r.engineeringScore != null) dims.push({ name: '工程规范', value: r.engineeringScore })
  if (r.jobFitScore != null) dims.push({ name: '岗位契合', value: r.jobFitScore })
  return dims
})

/** 少于三个角就不是雷达图了（一个点是点、两个点是线段），这时候不画 */
const canRenderRadar = computed(() => radarDims.value.length >= 3)

function renderRadarChart(): void {
  if (!radarChartRef.value || !canRenderRadar.value) return
  if (!radarInstance) {
    radarInstance = echarts.init(radarChartRef.value)
    // 容器是 v-if 出来的，可能晚于 onMounted 才存在 —— 在这里挂观察器才能保证覆盖到
    radarResizeObserver?.observe(radarChartRef.value)
  }

  const isDark = theme.isDark
  const dims = radarDims.value

  const option: echarts.EChartsCoreOption = {
    tooltip: {
      ...getGlassTooltipOption(isDark),
      trigger: 'item',
    },
    radar: {
      indicator: dims.map((d) => ({ name: d.name, max: 100 })),
      center: ['50%', '52%'],
      radius: '68%',
      splitNumber: 4,
      axisName: {
        color: isDark ? 'rgba(255, 255, 255, 0.75)' : 'rgba(0, 0, 0, 0.65)',
        fontSize: 11,
        fontWeight: 'bold',
      },
      splitLine: {
        lineStyle: {
          color: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)',
        },
      },
      splitArea: {
        show: true,
        areaStyle: {
          color: isDark
            ? ['rgba(255, 255, 255, 0.02)', 'rgba(255, 255, 255, 0.05)']
            : ['rgba(0, 0, 0, 0.01)', 'rgba(0, 0, 0, 0.03)'],
        },
      },
      axisLine: {
        lineStyle: {
          color: isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.12)',
        },
      },
    },
    series: [
      {
        name: '能力维度评分',
        type: 'radar',
        data: [
          {
            value: dims.map((d) => d.value),
            name: '得分表现',
            symbol: 'circle',
            symbolSize: 6,
            itemStyle: {
              color: '#007aff',
            },
            lineStyle: {
              width: 2.5,
              color: '#007aff',
            },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 1, 1, [
                { offset: 0, color: 'rgba(0, 122, 255, 0.45)' },
                { offset: 1, color: 'rgba(175, 82, 222, 0.25)' },
              ]),
            },
          },
        ],
      },
    ],
  }

  radarInstance.setOption(option, true)
}

/**
 * 销毁图表实例。
 *
 * ⚠️ 维度不足时容器会被 `v-if` 从 DOM 移除，实例必须一起销毁 ——
 *    否则下次挂载会拿到一个指向已脱离文档的 canvas，图表不显示也不报错。
 */
function disposeRadar(): void {
  radarInstance?.dispose()
  radarInstance = null
}

watch([report, stage, canRenderRadar], () => {
  void nextTick(() => {
    if (canRenderRadar.value) renderRadarChart()
    else disposeRadar()
  })
})

watch(
  () => theme.isDark,
  () => {
    void nextTick(() => renderRadarChart())
  },
)

onMounted(() => {
  // 观察器先建好：雷达图容器是 v-if 出来的，可能要等报告加载完才存在
  radarResizeObserver = new ResizeObserver(() => {
    radarInstance?.resize()
  })
  void load().then(() => {
    void nextTick(() => renderRadarChart())
  })
})

onUnmounted(() => {
  radarResizeObserver?.disconnect()
  radarResizeObserver = null
  disposeRadar()
})
</script>

<template>
  <div v-loading="loading" class="page">
    <header v-reveal="{ duration: 400 }" class="head">
      <el-button text :icon="Back" @click="router.push({ name: 'interviews' })">返回列表</el-button>

      <div class="head__main">
        <h1 class="head__title">{{ detail?.title ?? '模拟面试' }}</h1>
        <p class="head__meta">
          <template v-if="detail">
            {{ TYPE_TEXT[detail.interviewType] ?? detail.interviewType }} ·
            {{ DIFF_TEXT[detail.difficulty] ?? detail.difficulty }} · 官方智库真题增强
            <template v-if="questions.length">
              · 已答 {{ answeredCount }}/{{ questions.length }}</template
            >
          </template>
        </p>
      </div>

      <div class="head__actions">
        <!-- 结束按钮只在「全答完了」时才亮 —— 没答完就结束会白瞎这场面试 -->
        <el-button
          v-if="stage === 'answering'"
          type="primary"
          :icon="Check"
          :disabled="!allAnswered || finishTask.running.value"
          :loading="finishTask.running.value"
          @click="onFinish"
        >
          {{
            finishTask.running.value ? `生成报告中 ${finishTask.elapsed.value}s` : '结束并生成报告'
          }}
        </el-button>
        <el-button text type="danger" :icon="Delete" @click="onRemove">删除</el-button>
      </div>
    </header>

    <!-- AI 深度思考推理流可视化（出题阶段） -->
    <AiThinkingStream
      v-if="generateTask.running.value"
      :running="generateTask.running.value"
      :elapsed="generateTask.elapsed.value"
      mode="interview_generate"
    />

    <!-- AI 深度思考推理流可视化（生成报告阶段） -->
    <AiThinkingStream
      v-else-if="finishTask.running.value"
      :running="finishTask.running.value"
      :elapsed="finishTask.elapsed.value"
      mode="interview_report"
    />

    <!-- 单题作答评分等待提示（快接口，数秒内） -->
    <div v-else-if="answerTask.running.value" class="waiting">
      <span class="waiting__spinner" />
      <div>
        <p class="waiting__title">正在深度评析作答内容，已用时 {{ answerTask.elapsed.value }} 秒</p>
        <p class="waiting__sub">AI 面试官正在综合评分并准备下一道针对性考题，请稍候...</p>
      </div>
    </div>

    <!-- ---------- 加载失败 ---------- -->
    <section v-if="stage === 'failed'" class="pane pane--center">
      <h2 class="pane__title">加载不出来</h2>
      <p class="pane__text">这场面试可能已经被删掉了，或者网络有问题。</p>
      <div class="pane__actions">
        <el-button type="primary" @click="load">重试</el-button>
        <el-button @click="router.push({ name: 'interviews' })">回列表</el-button>
      </div>
    </section>

    <!-- ---------- ① 还没出题 ---------- -->
    <section v-else-if="stage === 'empty'" class="pane pane--center">
      <h2 class="pane__title">还没出题</h2>

      <!--
        ⚠️ 防御：创建时如果简历和职位都没给，出题接口会直接报错
        （Python 服务：「简历和 JD 至少要提供一个」）。
        新建的面试已经在弹窗里挡住了，但老数据可能两个都空 ——
        与其让用户点了看一个红框，不如现在就说清楚。
      -->
      <template v-if="!detail?.resumeId && !detail?.jobId">
        <p class="pane__text">
          这场面试创建时没有关联简历和职位，AI 没法出和你相关的题 ——
          请回列表重新建一场，至少选一个。
        </p>
        <el-button type="primary" @click="router.push({ name: 'interviews' })">
          回列表重新创建
        </el-button>
      </template>

      <template v-else>
        <p class="pane__text">
          点下面的按钮让 AI 结合你的简历、目标岗位及 全站官方智库高频真题为你出题。这一步要等一会儿。
        </p>
        <el-button
          type="primary"
          :icon="MagicStick"
          :loading="generateTask.running.value"
          :disabled="generateTask.running.value"
          @click="onGenerate"
        >
          生成题目
        </el-button>
      </template>
    </section>

    <!-- ---------- ② 出好题了，还没开始 ---------- -->
    <section v-else-if="stage === 'ready'" class="pane">
      <h2 class="pane__title">题目已就绪（{{ questions.length }} 道）</h2>
      <p class="pane__text">
        开始后逐题作答，每题提交后立刻能看到点评和得分。中途可以退出，回来接着答。
      </p>

      <ol class="preview">
        <li v-for="q in questions" :key="q.id">
          <span class="preview__no">{{ q.questionNo }}</span>
          <span class="preview__q">{{ q.question }}</span>
          <span class="preview__type">{{ QT_TEXT[q.questionType ?? ''] ?? q.questionType }}</span>
        </li>
      </ol>

      <div class="pane__actions">
        <el-button type="primary" :icon="VideoPlay" @click="onStart">开始作答</el-button>
        <!-- 出题是幂等的，不满意可以重出 —— 但要说清会覆盖 -->
        <el-button
          :icon="MagicStick"
          :loading="generateTask.running.value"
          :disabled="generateTask.running.value"
          @click="onGenerate"
        >
          重新出题
        </el-button>
      </div>
      <p class="pane__note">重新出题会覆盖现有的 {{ questions.length }} 道题。</p>
    </section>

    <!-- ---------- ③ 作答中 ---------- -->
    <div v-else-if="stage === 'answering'" class="room">
      <!-- 题号导航 -->
      <nav class="nav">
        <button
          v-for="(q, i) in questions"
          :key="q.id"
          type="button"
          class="nav__item"
          :class="{
            'nav__item--on': i === cursor,
            'nav__item--done': q.answered,
          }"
          :title="
            q.answered
              ? `第 ${q.questionNo} 题（已答 ${q.score ?? '-'} 分）`
              : `第 ${q.questionNo} 题`
          "
          @click="goTo(i)"
        >
          {{ q.questionNo }}
        </button>
      </nav>

      <!-- 题目 + 作答 -->
      <section class="pane">
        <div class="q__head">
          <span class="q__no">第 {{ current?.questionNo }} 题</span>
          <span v-if="current?.questionType" class="q__badge">
            {{ QT_TEXT[current.questionType] ?? current.questionType }}
          </span>
          <span v-if="current?.difficulty" class="q__badge q__badge--dim">
            {{ DIFF_TEXT[current.difficulty] ?? current.difficulty }}
          </span>
        </div>

        <p class="q__text">{{ current?.question }}</p>

        <!-- 已答：显示自己的回答 + 点评 -->
        <template v-if="current?.answered">
          <div class="block">
            <h3 class="block__label">你的回答</h3>
            <p class="block__text">{{ current.userAnswer || '（空）' }}</p>
          </div>

          <div class="block">
            <h3 class="block__label">
              点评
              <span v-if="current.score !== null" class="score">{{ current.score }} 分</span>
            </h3>
            <InterviewAnalysisView :analysis="current.aiAnalysis" />
          </div>

          <!-- 参考答案要点只在答完之后给 —— 答之前给等于送答案 -->
          <div v-if="current.expectedPoints.length" class="block">
            <h3 class="block__label">参考要点</h3>
            <ul class="points">
              <li v-for="(p, i) in current.expectedPoints" :key="i">{{ p }}</li>
            </ul>
          </div>

          <el-button
            v-if="cursor < questions.length - 1"
            type="primary"
            :icon="Promotion"
            @click="onNext"
          >
            下一题
          </el-button>
        </template>

        <!-- 未答：输入框 -->
        <template v-else>
          <h3 class="block__label">你的回答</h3>
          <el-input
            v-model="answerText"
            type="textarea"
            :rows="10"
            placeholder="尽量写具体：用了什么方案、遇到什么问题、结果如何。答得越具体，点评越有用。"
          />
          <div class="pane__actions">
            <el-button
              type="primary"
              :icon="Promotion"
              :loading="answerTask.running.value"
              :disabled="answerTask.running.value"
              @click="onSubmitAnswer"
            >
              提交答案
            </el-button>
          </div>
        </template>
      </section>
    </div>

    <!-- ---------- ④ 报告 ---------- -->
    <div v-else-if="stage === 'report'" class="report">
      <template v-if="report">
        <section class="pane mf-glass-card-interactive">
          <h2 class="pane__title">全景能力诊断与总评</h2>

          <div class="report-overview-grid">
            <div class="report-overview-left">
              <div class="scores">
                <div class="scores__main">
                  <span class="scores__value">{{ report.overallScore ?? '-' }}</span>
                  <span class="scores__label">综合得分</span>
                </div>
                <!--
                  分项分数跟随 radarDims 渲染 —— 雷达图有几个维度，这里就有几列。
                  写死三列会和雷达图对不上：后端补上工程 / 岗位之后，
                  图上是五个角、旁边却只有三个数，用户会以为漏了。
                -->
                <div class="scores__sub">
                  <div v-for="d in radarDims" :key="d.name" class="scores__item">
                    <span class="scores__n">{{ d.value }}</span>
                    <span class="scores__t">{{ d.name }}</span>
                  </div>
                </div>
              </div>

              <!--
                综合分口径说明。权重是产品设定（技术 40 / 问题解决 20 / 沟通 20 /
                工程 10 / 岗位 10），没有任何真实结果可用来校准 —— 所以不能让用户
                以为它有。

                ⚠️ 文案里刻意不写「五个维度」也不列百分比：
                   · 历史报告只有三个维度，写「五个」在那份报告上就是错的；
                   · 后端一调权重，列出的百分比就过期，两份数字必然漂移。
              -->
              <p class="scores__note">
                综合分由分项得分按固定权重加权得出。权重是产品设定，用来对比自己的多场练习，不代表招聘方的评价标准。
              </p>

              <div
                v-if="report.reportText"
                class="report__text md"
                v-html="renderMarkdown(report.reportText)"
              />
              <p class="report__time">评估生成于 {{ formatDateTime(report.createdAt) }}</p>
            </div>

            <!-- 能力雷达图：维度全部来自报告里真实存在的分数，不推算 -->
            <div class="report-overview-right">
              <div v-if="canRenderRadar" ref="radarChartRef" class="radar-box" />
              <div v-else class="radar-box radar-box--empty">
                <p>这份报告的维度评分不足三项，画不出能力分布图。</p>
                <p class="radar-box__hint">左侧的分项得分仍然有效。</p>
              </div>
            </div>
          </div>
        </section>

        <div class="cols">
          <section class="pane">
            <h2 class="pane__title">做得好的</h2>
            <ul class="points points--ok">
              <li v-for="(s, i) in report.strengths" :key="i">{{ s }}</li>
            </ul>
            <el-empty v-if="!report.strengths.length" :image-size="60" description="（无）" />
          </section>

          <section class="pane">
            <h2 class="pane__title">需要改进的</h2>
            <ul class="points points--warn">
              <li v-for="(w, i) in report.weaknesses" :key="i">{{ w }}</li>
            </ul>
            <el-empty v-if="!report.weaknesses.length" :image-size="60" description="（无）" />
          </section>
        </div>

        <section class="pane">
          <h2 class="pane__title">下一步怎么练</h2>
          <ul class="points">
            <li v-for="(s, i) in report.suggestions" :key="i">{{ s }}</li>
          </ul>
          <el-empty v-if="!report.suggestions.length" :image-size="60" description="（无）" />
        </section>

        <!-- 逐题回顾：报告是总览，细节还在每题里 -->
        <section class="pane">
          <h2 class="pane__title">逐题回顾</h2>
          <div v-for="(q, i) in questions" :key="q.id" class="review">
            <div class="review__head">
              <span class="q__no">第 {{ q.questionNo }} 题</span>
              <span v-if="q.score !== null" class="score">{{ q.score }} 分</span>
            </div>
            <p class="q__text q__text--sm">{{ q.question }}</p>
            <p class="block__text block__text--sm">{{ q.userAnswer || '（没答）' }}</p>
            <InterviewAnalysisView v-if="q.aiAnalysis" :analysis="q.aiAnalysis" compact />
            <el-divider v-if="i < questions.length - 1" />
          </div>
        </section>
      </template>

      <!-- 状态是 FINISHED 但报告拉不到（生成失败）—— 给个重试入口 -->
      <section v-else class="pane pane--center">
        <h2 class="pane__title">报告还没生成好</h2>
        <p class="pane__text">可以重新生成一次。</p>
        <el-button
          type="primary"
          :loading="finishTask.running.value"
          :disabled="finishTask.running.value"
          @click="onFinish"
        >
          生成报告
        </el-button>
      </section>
    </div>
  </div>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-5);
  max-width: 1080px;
  margin: 0 auto;
}

/* ---------- 头部 ---------- */
.head {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-4);
  align-items: center;
}

.head__main {
  flex: 1;
  min-width: 0;
}

.head__title {
  margin: 0 0 var(--mf-space-1);
  font-size: var(--mf-font-xl);
  font-weight: var(--mf-weight-medium);
  letter-spacing: -0.02em;
}

.head__meta {
  margin: 0;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-tertiary);
}

.head__actions {
  display: flex;
  gap: var(--mf-space-2);
  align-items: center;
}

/* ---------- 等待 ---------- */
.waiting {
  display: flex;
  gap: var(--mf-space-4);
  align-items: center;
  padding: var(--mf-space-5);
  background-color: var(--mf-bg-subtle);
  border-radius: var(--mf-radius-md);
}

.waiting__spinner {
  flex: none;
  width: 22px;
  height: 22px;
  border: 2px solid var(--mf-border-strong);
  border-top-color: var(--mf-primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .waiting__spinner {
    animation: none;
  }
}

.waiting__title {
  margin: 0 0 2px;
  font-size: var(--mf-font-sm);
  font-weight: var(--mf-weight-medium);
}

.waiting__sub {
  margin: 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

/* ---------- 通用面板 ---------- */
.pane {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-4);
  padding: var(--mf-space-5);
  background-color: var(--mf-glass-card);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-lg);
}

.pane--center {
  align-items: center;
  padding: var(--mf-space-8);
  text-align: center;
}

.pane__title {
  margin: 0;
  font-size: var(--mf-font-md);
  font-weight: var(--mf-weight-medium);
}

.pane__text {
  margin: 0;
  font-size: var(--mf-font-sm);
  line-height: 1.7;
  color: var(--mf-text-secondary);
}

.pane__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-3);
}

.pane__note {
  margin: 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

/* ---------- 题目预览 ---------- */
.preview {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.preview li {
  display: flex;
  gap: var(--mf-space-3);
  align-items: baseline;
  padding: var(--mf-space-2) 0;
  border-bottom: 1px solid var(--mf-glass-border-soft);
}

.preview li:last-child {
  border-bottom: none;
}

.preview__no {
  flex: none;
  width: 20px;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.preview__q {
  flex: 1;
  font-size: var(--mf-font-sm);
  line-height: 1.6;
  color: var(--mf-text-secondary);
}

.preview__type {
  flex: none;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

/* ---------- 作答 ---------- */
.room {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-4);
}

.nav {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-2);
}

.nav__item {
  width: 32px;
  height: 32px;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
  cursor: pointer;
  background-color: var(--mf-glass-tint);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-md);
  transition:
    background-color var(--mf-duration-fast) var(--mf-ease-out),
    color var(--mf-duration-fast) var(--mf-ease-out);
}

.nav__item:hover {
  color: var(--mf-text-primary);
  background-color: var(--mf-glass-tint-strong);
}

/* 已答的给个实底 —— 一眼看出还剩哪几题 */
.nav__item--done {
  color: var(--mf-success-text);
  background-color: var(--mf-success-subtle);
}

.nav__item--on {
  color: var(--mf-text-primary);
  background-color: var(--mf-primary-subtle);
  border-color: var(--mf-primary);
}

.nav__item:focus-visible {
  outline: 2px solid var(--mf-primary);
  outline-offset: 2px;
}

.q__head {
  display: flex;
  gap: var(--mf-space-2);
  align-items: center;
}

.q__no {
  font-size: var(--mf-font-xs);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-primary-text);
}

.q__badge {
  padding: 0 var(--mf-space-2);
  font-size: var(--mf-font-xs);
  color: var(--mf-primary-text);
  background-color: var(--mf-primary-subtle);
  border-radius: var(--mf-radius-pill);
}

.q__badge--dim {
  color: var(--mf-text-tertiary);
  background-color: var(--mf-bg-subtle);
}

.q__text {
  margin: 0;
  font-size: var(--mf-font-md);
  font-weight: var(--mf-weight-medium);
  line-height: 1.7;
}

.q__text--sm {
  font-size: var(--mf-font-sm);
  font-weight: 400;
}

.block {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-2);
}

.block__label {
  display: flex;
  gap: var(--mf-space-2);
  align-items: baseline;
  margin: 0;
  font-size: var(--mf-font-xs);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-tertiary);
  letter-spacing: 0.04em;
}

.block__text {
  margin: 0;
  font-size: var(--mf-font-sm);
  line-height: 1.7;
  color: var(--mf-text-secondary);
  white-space: pre-wrap;
}

.block__text--sm {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.score {
  padding: 0 var(--mf-space-2);
  font-size: var(--mf-font-xs);
  color: var(--mf-primary-text);
  background-color: var(--mf-primary-subtle);
  border-radius: var(--mf-radius-pill);
}

.sub__label {
  margin: var(--mf-space-3) 0 var(--mf-space-1);
  font-size: var(--mf-font-xs);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-secondary);
}

.points {
  margin: 0;
  padding-left: 1.2em;
  font-size: var(--mf-font-sm);
  line-height: 1.8;
  color: var(--mf-text-secondary);
}

.points--ok li::marker {
  color: var(--mf-success);
}

.points--warn li::marker {
  color: var(--mf-warning);
}

/* ---------- 报告 ---------- */
.report {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-4);
}

.report-overview-grid {
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: var(--mf-space-6);
  align-items: center;
}

@media (width <= 880px) {
  .report-overview-grid {
    grid-template-columns: 1fr;
  }
}

.report-overview-left {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-4);
}

.radar-box {
  width: 100%;
  height: 250px;
}

/* 维度不足、画不出图时的占位。居中一行说明，不装成一张空图 */
.radar-box--empty {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-2);
  align-items: center;
  justify-content: center;
  padding: var(--mf-space-4);
  font-size: var(--mf-font-sm);
  color: var(--mf-text-tertiary);
  text-align: center;
  border: 1px dashed var(--mf-border-soft);
  border-radius: var(--mf-radius-md);
}

.radar-box--empty p {
  margin: 0;
}

.radar-box__hint {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
  opacity: 0.8;
}

.scores {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-6);
  align-items: center;
}

.scores__main {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.scores__value {
  font-size: 44px;
  font-weight: var(--mf-weight-medium);
  line-height: 1.1;
  color: var(--mf-primary-text);
  letter-spacing: -0.03em;
}

.scores__label {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.scores__sub {
  display: flex;
  gap: var(--mf-space-5);
}

.scores__item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.scores__n {
  font-size: var(--mf-font-lg);
  font-weight: var(--mf-weight-medium);
}

/* 综合分口径说明。压成 tertiary 小字 —— 它是要交代清楚的话，不该抢分数的视线 */
.scores__note {
  margin: var(--mf-space-3) 0 0;
  font-size: var(--mf-font-xs);
  line-height: 1.7;
  color: var(--mf-text-tertiary);
}

.scores__t {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.report__text {
  margin: 0;
  font-size: var(--mf-font-sm);
  line-height: 1.8;
  color: var(--mf-text-secondary);
  white-space: pre-wrap;
}

.report__time {
  margin: 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.cols {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--mf-space-4);
}

@media (width <= 800px) {
  .cols {
    grid-template-columns: 1fr;
  }
}

.review {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-2);
}

.review__head {
  display: flex;
  gap: var(--mf-space-3);
  align-items: center;
}
</style>
