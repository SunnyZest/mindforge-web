<script setup lang="ts">
import { Clock, Connection, Cpu, DataLine, Refresh, Stopwatch, Timer, TrendCharts } from '@element-plus/icons-vue'
import * as echarts from 'echarts/core'
import { BarChart, LineChart } from 'echarts/charts'
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([
  BarChart,
  LineChart,
  GridComponent,
  LegendComponent,
  TooltipComponent,
  CanvasRenderer,
])
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch, type Component } from 'vue'

import {
  BizError,
  formatCount,
  getChartTokens,
  getGlassTooltipOption,
  withAlpha,
  type PerfBreakdownVO,
  type PerfMetricType,
  type PerfTrendVO,
  type PerfTypeSummaryVO,
} from '@mindforge/shared'

import { metricsApi } from '@/api/metrics'
import { useThemeStore } from '@/stores/theme'

const theme = useThemeStore()

const TYPES: PerfMetricType[] = [
  'AI_CALL',
  'AI_TTFT',
  'ASYNC_TASK',
  'ASYNC_QUEUE',
  'HTTP_API',
  'SQL',
]

const TYPE_META: Record<PerfMetricType, { label: string; hint: string; icon: Component }> = {
  AI_CALL: { label: 'AI 调用', hint: 'Java → Python AI 服务（含流式）', icon: Cpu },
  AI_TTFT: { label: '首字延迟 (TTFT)', hint: '流式对话首个内容 token 的等待时间', icon: Stopwatch },
  ASYNC_TASK: { label: '异步长任务', hint: '出题 / 报告 / 简历优化 / 岗位匹配', icon: Timer },
  ASYNC_QUEUE: { label: '任务排队', hint: '异步任务从提交到开始执行的等待时间', icon: Clock },
  HTTP_API: { label: 'HTTP 接口', hint: '关键用户端接口整体耗时', icon: Connection },
  SQL: { label: 'SQL 耗时', hint: 'MyBatis Mapper 语句（不含指标自身）', icon: DataLine },
}

const loading = ref(false)
const summary = ref<PerfTypeSummaryVO[]>([])
const breakdowns = reactive<Record<PerfMetricType, PerfBreakdownVO[]>>({
  AI_CALL: [],
  AI_TTFT: [],
  ASYNC_TASK: [],
  ASYNC_QUEUE: [],
  HTTP_API: [],
  SQL: [],
})
const trends = reactive<Record<PerfMetricType, PerfTrendVO[]>>({
  AI_CALL: [],
  AI_TTFT: [],
  ASYNC_TASK: [],
  ASYNC_QUEUE: [],
  HTTP_API: [],
  SQL: [],
})
const activeType = ref<PerfMetricType>('AI_CALL')

const range = ref<[string, string] | null>(null)
const activePreset = ref<number | null>(7)
const PRESETS = [
  { label: '近 7 天', days: 7 },
  { label: '近 30 天', days: 30 },
  { label: '近 90 天', days: 90 },
]

const summaryByType = computed(() => {
  const map = {} as Record<PerfMetricType, PerfTypeSummaryVO | undefined>
  summary.value.forEach((item) => {
    map[item.type] = item
  })
  return map
})

const cards = computed(() =>
  TYPES.map((type) => ({
    type,
    ...TYPE_META[type],
    data: summaryByType.value[type],
  })),
)

function isoDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function applyPreset(days: number): void {
  activePreset.value = days
  const to = new Date()
  const from = new Date()
  from.setDate(from.getDate() - (days - 1))
  range.value = [isoDate(from), isoDate(to)]
  void load()
}

function onRangeChange(): void {
  activePreset.value = null
  void load()
}

function fail(e: unknown, fallback: string): void {
  ElMessage.error(e instanceof BizError ? e.message : fallback)
}

async function load(): Promise<void> {
  loading.value = true
  const query = range.value ? { from: range.value[0], to: range.value[1] } : {}
  try {
    const [s, perType] = await Promise.all([
      metricsApi.summary(query),
      Promise.all(
        TYPES.map(async (type) => ({
          breakdown: await metricsApi.breakdown(type, query),
          trend: await metricsApi.trend(type, query),
        })),
      ),
    ])
    summary.value = s
    TYPES.forEach((type, i) => {
      breakdowns[type] = perType[i].breakdown
      trends[type] = perType[i].trend
    })
    updateChart()
  } catch (e) {
    fail(e, '加载失败')
  } finally {
    loading.value = false
  }
}

function formatMs(ms: number): string {
  if (!ms) return '-'
  return ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`
}

function formatRate(rate: number, requests: number): string {
  return requests ? `${(rate * 100).toFixed(1)}%` : '-'
}

const AI_SCENE_LABELS: Record<string, string> = {
  RAG_CHAT: '知识库问答',
  RAG_CHAT_STREAM: '知识库问答（流式）',
  RAG_SEARCH: '知识库检索',
  RESUMES_PARSE: '简历解析',
  RESUMES_ANALYZE: '简历分析',
  RESUMES_MATCH: '简历岗位匹配',
  JOBS_PARSE: '职位解析',
  SALARY_ESTIMATE: '薪资估算',
  INTERVIEWS_GENERATE: '面试出题',
  INTERVIEWS_ANALYZE: '作答评分',
  INTERVIEWS_REPORT: '面试报告',
  TOOLS_URL_EXTRACT: '链接内容抽取',
  CALENDAR_EXTRACT_INVITATION: '面试邀约识别',
  AGENT_MCP_DISCOVER: 'MCP 工具发现',
  AGENT_TOOLS_TEST: 'Agent 工具测试',
  AGENT_RUNTIME_STATUS: 'Agent 运行时状态',
  UNKNOWN: '未分类',
}

const TASK_LABELS: Record<string, string> = {
  RESUME_OPTIMIZE: '简历优化',
  JOB_MATCH: '岗位匹配',
  INTERVIEW_GENERATE: '面试出题',
  INTERVIEW_REPORT: '面试报告',
}

function displayName(name: string): string {
  if (activeType.value === 'AI_CALL' || activeType.value === 'AI_TTFT') {
    return AI_SCENE_LABELS[name] || name
  }
  if (activeType.value === 'ASYNC_TASK') return TASK_LABELS[name] || name
  if (activeType.value === 'SQL') {
    return name.replace(/^com\.zest\.mindforgeai\.mapper\./, '')
  }
  return name
}

function hasFriendlyName(name: string): boolean {
  return displayName(name) !== name
}

const activeLabel = computed(() => TYPE_META[activeType.value].label)

// ---------- ECharts ----------
const chartRef = ref<HTMLDivElement | null>(null)
let chartInstance: echarts.ECharts | null = null
let resizeObserver: ResizeObserver | null = null

function renderChart(): void {
  if (!chartRef.value) return
  if (!chartInstance) {
    chartInstance = echarts.init(chartRef.value)
  }

  const isDark = theme.isDark
  const tokens = getChartTokens()
  const rows = trends[activeType.value]
  const times = rows.map((r) => r.time.slice(5))
  const requests = rows.map((r) => r.requests)
  const avg = rows.map((r) => r.avgDurationMs)
  const p95 = rows.map((r) => r.p95Ms)

  const axisColor = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)'
  const splitColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)'

  const option: echarts.EChartsCoreOption = {
    tooltip: {
      trigger: 'axis',
      ...getGlassTooltipOption(isDark),
    },
    legend: {
      data: ['请求数', '平均耗时', 'P95'],
      top: 6,
      textStyle: { color: axisColor, fontSize: 12 },
    },
    grid: { left: '3%', right: '5%', top: '52px', bottom: '24px', containLabel: true },
    xAxis: {
      type: 'category',
      data: times,
      axisLine: { lineStyle: { color: splitColor } },
      axisLabel: { color: axisColor, fontSize: 11 },
      axisTick: { show: false },
    },
    yAxis: [
      {
        type: 'value',
        name: '请求 (次)',
        nameTextStyle: { color: axisColor, fontSize: 11 },
        splitLine: { lineStyle: { color: splitColor, type: 'dashed' } },
        axisLabel: { color: axisColor, fontSize: 11 },
      },
      {
        type: 'value',
        name: '耗时 (ms)',
        nameTextStyle: { color: axisColor, fontSize: 11 },
        splitLine: { show: false },
        axisLabel: { color: axisColor, fontSize: 11 },
      },
    ],
    series: [
      {
        name: '请求数',
        type: 'bar',
        data: requests,
        yAxisIndex: 0,
        barMaxWidth: 26,
        itemStyle: { color: withAlpha(tokens.primary, 0.55), borderRadius: [4, 4, 0, 0] },
      },
      {
        name: '平均耗时',
        type: 'line',
        data: avg,
        yAxisIndex: 1,
        smooth: true,
        showSymbol: false,
        itemStyle: { color: tokens.accent },
        lineStyle: { width: 2.5, color: tokens.accent },
      },
      {
        name: 'P95',
        type: 'line',
        data: p95,
        yAxisIndex: 1,
        smooth: true,
        showSymbol: false,
        itemStyle: { color: tokens.ai },
        lineStyle: { width: 2, color: tokens.ai, type: 'dashed' },
      },
    ],
  }

  chartInstance.setOption(option, true)
}

function updateChart(): void {
  void nextTick(renderChart)
}

watch([activeType, () => trends[activeType.value]], () => updateChart())
watch(
  () => theme.isDark,
  () => updateChart(),
)

onMounted(() => {
  applyPreset(7)
  resizeObserver = new ResizeObserver(() => chartInstance?.resize())
  if (chartRef.value) resizeObserver.observe(chartRef.value)
})

onUnmounted(() => {
  resizeObserver?.disconnect()
  chartInstance?.dispose()
})
</script>

<template>
  <div v-loading="loading" class="page">
    <header class="page__head">
      <div>
        <h1 class="page__title">性能监控</h1>
        <p class="page__sub">AI 调用、首字延迟、异步任务、任务排队、关键接口与 SQL 的耗时、成功率与 P95</p>
      </div>

      <div class="page__actions">
        <el-button
          v-for="p in PRESETS"
          :key="p.days"
          size="small"
          :type="activePreset === p.days ? 'primary' : 'default'"
          @click="applyPreset(p.days)"
        >
          {{ p.label }}
        </el-button>

        <el-date-picker
          v-model="range"
          type="daterange"
          value-format="YYYY-MM-DD"
          range-separator="至"
          start-placeholder="开始"
          end-placeholder="结束"
          class="page__range"
          @change="onRangeChange"
        />

        <el-button :icon="Refresh" @click="load">刷新</el-button>
      </div>
    </header>

    <div class="cards">
      <div v-for="c in cards" :key="c.type" class="card mf-glass-card-interactive">
        <div class="card__t">
          <el-icon class="card__icon"><component :is="c.icon" /></el-icon>
          <span>{{ c.label }}</span>
        </div>
        <div class="card__n">{{ formatCount(c.data?.requests ?? 0) }}</div>
        <div class="card__sub mf-glass--chip">
          成功 {{ formatCount(c.data?.successCount ?? 0) }} · 失败
          {{ formatCount(c.data?.failedCount ?? 0) }}
        </div>
        <div class="card__meta">
          <span>成功率 {{ formatRate(c.data?.successRate ?? 0, c.data?.requests ?? 0) }}</span>
          <span>均值 {{ formatMs(c.data?.avgDurationMs ?? 0) }}</span>
          <span>P95 {{ formatMs(c.data?.p95Ms ?? 0) }}</span>
        </div>
        <div class="card__hint">{{ c.hint }}</div>
      </div>
    </div>

    <section class="pane mf-glass-card-interactive">
      <h2 class="pane__title">
        <el-icon class="title-icon"><TrendCharts /></el-icon>
        {{ activeLabel }}耗时趋势
      </h2>

      <div v-show="trends[activeType].length" ref="chartRef" class="echarts-box" />
      <el-empty
        v-if="!trends[activeType].length"
        :image-size="70"
        description="这段时间没有记录"
      />
    </section>

    <section class="pane mf-glass-card-interactive">
      <el-tabs v-model="activeType">
        <el-tab-pane
          v-for="t in TYPES"
          :key="t"
          :label="TYPE_META[t].label"
          :name="t"
        />
      </el-tabs>

      <el-table :data="breakdowns[activeType]" border stripe size="small" max-height="420">
        <el-table-column label="名称" min-width="220" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="name-cell">{{ displayName(row.name) }}</span>
            <span v-if="hasFriendlyName(row.name)" class="name-code">{{ row.name }}</span>
          </template>
        </el-table-column>
        <el-table-column label="请求" width="80" align="right">
          <template #default="{ row }">{{ formatCount(row.requests) }}</template>
        </el-table-column>
        <el-table-column label="失败" width="80" align="right">
          <template #default="{ row }">
            <span :class="{ bad: row.failedCount > 0 }">{{ row.failedCount }}</span>
          </template>
        </el-table-column>
        <el-table-column label="成功率" width="90" align="right">
          <template #default="{ row }">{{ formatRate(row.successRate, row.requests) }}</template>
        </el-table-column>
        <el-table-column label="平均" width="95" align="right">
          <template #default="{ row }">{{ formatMs(row.avgDurationMs) }}</template>
        </el-table-column>
        <el-table-column label="P50" width="95" align="right">
          <template #default="{ row }">{{ formatMs(row.p50Ms) }}</template>
        </el-table-column>
        <el-table-column label="P95" width="95" align="right">
          <template #default="{ row }">{{ formatMs(row.p95Ms) }}</template>
        </el-table-column>
        <el-table-column label="最大" width="95" align="right">
          <template #default="{ row }">{{ formatMs(row.maxMs) }}</template>
        </el-table-column>
      </el-table>
      <el-empty
        v-if="!breakdowns[activeType].length"
        :image-size="70"
        description="这段时间没有记录"
      />
    </section>
  </div>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-6);
}

.page__head {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-4);
  align-items: flex-end;
  justify-content: space-between;
  padding-bottom: var(--mf-space-1);
}

.page__title {
  margin: 0 0 var(--mf-space-1);
  font-size: var(--mf-font-xl);
  font-weight: var(--mf-weight-semibold);
  letter-spacing: -0.02em;
}

.page__sub {
  margin: 0;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-tertiary);
  line-height: 1.5;
}

.page__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-2);
  align-items: center;
}

.page__range {
  width: 260px;
}

.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: var(--mf-space-5);
}

.card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: var(--mf-space-2);
  padding: var(--mf-space-5) var(--mf-space-4);
  border-radius: var(--mf-radius-lg);
  min-height: 160px;
}

.card__t {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--mf-font-sm);
  font-weight: 500;
  color: var(--mf-text-secondary);
}

.card__icon {
  font-size: 15px;
  color: var(--mf-primary);
}

.card__n {
  font-size: 30px;
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: -0.03em;
  color: var(--mf-text-primary);
  font-variant-numeric: tabular-nums;
}

.card__sub {
  display: inline-flex;
  padding: 2px 10px;
  border-radius: 999px;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
}

.card__meta {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
  font-variant-numeric: tabular-nums;
}

.card__hint {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.pane {
  padding: var(--mf-space-5);
  border-radius: var(--mf-radius-lg);
}

.pane__title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 var(--mf-space-4);
  font-size: var(--mf-font-lg);
  font-weight: var(--mf-weight-semibold);
}

.title-icon {
  color: var(--mf-primary);
}

.echarts-box {
  width: 100%;
  height: 320px;
}

.name-cell {
  font-weight: 500;
}

.name-code {
  margin-left: 8px;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.bad {
  color: var(--mf-danger-text);
}

@media (width <= 900px) {
  .page__range {
    width: 100%;
  }
}
</style>