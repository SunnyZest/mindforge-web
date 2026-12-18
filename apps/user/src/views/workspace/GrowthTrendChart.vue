<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { LineChart } from 'echarts/charts'
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'
import * as echarts from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { getChartTokens, withAlpha, type GrowthTrendPointVO } from '@mindforge/shared'
import { useThemeStore } from '@/stores/theme'

echarts.use([LineChart, GridComponent, TooltipComponent, LegendComponent, CanvasRenderer])

const props = defineProps<{
  points: GrowthTrendPointVO[]
  latestScore: number | null
  delta: number | null
  averageScore: number | null
  masteredCount: number
  weakCount: number
}>()

const router = useRouter()
const theme = useThemeStore()
const chartRef = ref<HTMLDivElement | null>(null)
let chartInstance: echarts.ECharts | null = null
let resizeObserver: ResizeObserver | null = null

const hasPoints = computed(() => props.points.length > 0)

const deltaText = computed(() => {
  if (props.delta === null || props.delta === undefined) return '—'
  if (props.delta > 0) return `+${props.delta}`
  return String(props.delta)
})

const deltaClass = computed(() => {
  if (props.delta === null || props.delta === undefined || props.delta === 0) return 'flat'
  return props.delta > 0 ? 'up' : 'down'
})

function renderChart(): void {
  if (!chartRef.value || !hasPoints.value) return

  if (!chartInstance) {
    chartInstance = echarts.init(chartRef.value)
    resizeObserver?.observe(chartRef.value)
  }

  const isDark = theme.isDark
  const tokens = getChartTokens()
  const axisColor = isDark ? '#9ca3af' : '#6b7280'
  const splitColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'

  const dates = props.points.map((p) => (p.date ? p.date.slice(5) : ''))
  const overall = props.points.map((p) => p.overallScore)
  const technical = props.points.map((p) => p.technicalScore)

  const option: echarts.EChartsCoreOption = {
    grid: { left: 8, right: 16, top: 40, bottom: 8, containLabel: true },
    tooltip: {
      trigger: 'axis',
      backgroundColor: isDark ? 'rgba(17,24,39,0.94)' : 'rgba(255,255,255,0.96)',
      borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)',
      textStyle: { color: isDark ? '#e5e7eb' : '#1f2329', fontSize: 12 },
    },
    legend: {
      top: 0,
      right: 0,
      itemWidth: 12,
      itemHeight: 8,
      textStyle: { color: axisColor, fontSize: 11 },
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: dates,
      axisLabel: { color: axisColor, fontSize: 11 },
      axisLine: { lineStyle: { color: splitColor } },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      min: 0,
      max: 100,
      splitLine: { lineStyle: { color: splitColor } },
      axisLabel: { color: axisColor, fontSize: 11 },
    },
    series: [
      {
        name: '综合得分',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        data: overall,
        lineStyle: { width: 2.5, color: tokens.primary },
        itemStyle: { color: tokens.primary },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: withAlpha(tokens.primary, 0.3) },
              { offset: 1, color: withAlpha(tokens.primary, 0.02) },
            ],
          },
        },
      },
      {
        name: '技术深度',
        type: 'line',
        smooth: true,
        symbol: 'none',
        data: technical,
        lineStyle: { width: 1.5, type: 'dashed', color: tokens.success },
        itemStyle: { color: tokens.success },
      },
    ],
  }

  chartInstance.setOption(option, true)
}

function disposeChart(): void {
  chartInstance?.dispose()
  chartInstance = null
}

watch(
  () => props.points,
  () => {
    void nextTick(() => renderChart())
  },
  { deep: true },
)

watch(
  () => theme.isDark,
  () => {
    void nextTick(() => renderChart())
  },
)

onMounted(() => {
  resizeObserver = new ResizeObserver(() => chartInstance?.resize())
  void nextTick(() => renderChart())
})

onUnmounted(() => {
  resizeObserver?.disconnect()
  resizeObserver = null
  disposeChart()
})
</script>

<template>
  <div class="growth">
    <div class="growth__summary">
      <div class="growth__stat">
        <span class="growth__num">{{ latestScore ?? '—' }}</span>
        <span class="growth__label">最近一场</span>
      </div>
      <div class="growth__stat">
        <span class="growth__num" :class="deltaClass">{{ deltaText }}</span>
        <span class="growth__label">较上一场</span>
      </div>
      <div class="growth__stat">
        <span class="growth__num">{{ averageScore ?? '—' }}</span>
        <span class="growth__label">单题均分</span>
      </div>
      <div class="growth__stat">
        <span class="growth__num">{{ masteredCount }}</span>
        <span class="growth__label">已掌握考点</span>
      </div>
      <div class="growth__stat">
        <span class="growth__num warn">{{ weakCount }}</span>
        <span class="growth__label">待攻克</span>
      </div>
    </div>

    <div v-if="hasPoints" ref="chartRef" class="growth__chart" />
    <div v-else class="growth__empty">
      <p>完成一场模拟面试后，这里会开始记录你的分数变化。</p>
      <el-button type="primary" link @click="router.push('/interviews')">去练一场 →</el-button>
    </div>
  </div>
</template>

<style scoped>
.growth {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-4);
  width: 100%;
}

.growth__summary {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: var(--mf-space-4);
}

.growth__stat {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 0;
}

.growth__num {
  font-size: 28px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--mf-text-primary);
}

.growth__num.up {
  color: var(--mf-success-text);
}

.growth__num.down {
  color: var(--mf-danger-text);
}

.growth__num.warn {
  color: var(--mf-warning-text);
}

.growth__label {
  font-size: 13.5px;
  color: var(--mf-text-secondary);
}

.growth__chart {
  width: 100%;
  height: clamp(200px, 30vh, 320px);
}

.growth__empty {
  display: flex;
  flex-direction: column;
  gap: 4px;
  align-items: center;
  justify-content: center;
  min-height: 140px;
  font-size: 13.5px;
  color: var(--mf-text-secondary);
}

.growth__empty p {
  margin: 0;
}

@media (max-width: 720px) {
  .growth__summary {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
