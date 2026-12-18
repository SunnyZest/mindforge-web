<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { getChartTokens, withAlpha } from '@mindforge/shared'
import { useThemeStore } from '@/stores/theme'
import { RadarChart } from 'echarts/charts'
import * as echarts from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import type { RadarDimension } from '../composables/useJobMatchScore'

echarts.use([RadarChart, CanvasRenderer])

const props = withDefaults(
  defineProps<{
    dimensions: RadarDimension[]
    score?: number
  }>(),
  {
    score: 0,
  },
)

const theme = useThemeStore()
const chartRef = ref<HTMLDivElement | null>(null)
let chartInstance: echarts.ECharts | null = null
let resizeObserver: ResizeObserver | null = null

const hasValidData = computed(() => props.dimensions.length >= 3)

function renderChart(): void {
  if (!chartRef.value || !hasValidData.value) return

  if (!chartInstance) {
    chartInstance = echarts.init(chartRef.value)
    resizeObserver?.observe(chartRef.value)
  }

  const indicators = props.dimensions.map((d) => ({
    name: d.name,
    max: 100,
  }))

  const values = props.dimensions.map((d) => Math.min(100, Math.max(0, d.value)))

  const isDark = theme.isDark
  const tokens = getChartTokens()

  const option: echarts.EChartsCoreOption = {
    radar: {
      indicator: indicators,
      shape: 'polygon',
      splitNumber: 4,
      axisName: {
        color: isDark ? '#9ca3af' : '#4b5563',
        fontSize: 11,
        fontWeight: 500,
      },
      splitLine: {
        lineStyle: {
          color: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)',
        },
      },
      splitArea: {
        show: true,
        areaStyle: {
          color: isDark
            ? ['rgba(255, 255, 255, 0.01)', 'rgba(255, 255, 255, 0.03)']
            : ['rgba(0, 0, 0, 0.01)', 'rgba(0, 0, 0, 0.03)'],
        },
      },
      axisLine: {
        lineStyle: {
          color: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)',
        },
      },
    },
    series: [
      {
        type: 'radar',
        symbol: 'circle',
        symbolSize: 4,
        data: [
          {
            value: values,
            name: '岗位匹配度',
            lineStyle: {
              color: tokens.ai,
              width: 2,
            },
            itemStyle: {
              color: tokens.ai,
            },
            areaStyle: {
              color: {
                type: 'linear',
                x: 0,
                y: 0,
                x2: 0,
                y2: 1,
                colorStops: [
                  { offset: 0, color: withAlpha(tokens.ai, 0.42) },
                  { offset: 1, color: withAlpha(tokens.ai, 0.08) },
                ],
              },
            },
          },
        ],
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
  () => props.dimensions,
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
  resizeObserver = new ResizeObserver(() => {
    chartInstance?.resize()
  })
  void nextTick(() => renderChart())
})

onUnmounted(() => {
  resizeObserver?.disconnect()
  resizeObserver = null
  disposeChart()
})
</script>

<template>
  <div class="match-radar-wrap">
    <div v-if="hasValidData" ref="chartRef" class="radar-box" />
    <div v-else class="radar-box radar-box--empty">
      <p class="radar-box__hint">暂无足够维度生成匹配雷达</p>
    </div>
  </div>
</template>

<style scoped>
.match-radar-wrap {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.radar-box {
  width: 260px;
  height: 220px;
}

.radar-box--empty {
  display: grid;
  place-items: center;
  border-radius: var(--mf-radius-md);
  border: 1px dashed var(--mf-glass-border-soft);
  background: var(--mf-bg-subtle);
}

.radar-box__hint {
  margin: 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}
</style>
