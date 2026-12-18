<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import * as echarts from 'echarts/core'
import { RadarChart } from 'echarts/charts'
import { CanvasRenderer } from 'echarts/renderers'
import { getChartTokens, getGlassTooltipOption, withAlpha } from '@mindforge/shared'
import { useThemeStore } from '@/stores/theme'

echarts.use([RadarChart, CanvasRenderer])

const props = defineProps<{
  radarDims: { name: string; value: number }[]
  canRenderRadar: boolean
}>()

const theme = useThemeStore()
const radarChartRef = ref<HTMLDivElement | null>(null)
let radarInstance: echarts.ECharts | null = null
let radarResizeObserver: ResizeObserver | null = null

function renderRadarChart(): void {
  if (!radarChartRef.value || !props.canRenderRadar) return
  if (!radarInstance) {
    radarInstance = echarts.init(radarChartRef.value)
    radarResizeObserver?.observe(radarChartRef.value)
  }

  const isDark = theme.isDark
  const tokens = getChartTokens()
  const dims = props.radarDims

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
              color: tokens.primary,
            },
            lineStyle: {
              width: 2.5,
              color: tokens.primary,
            },
            areaStyle: {
              color: {
                type: 'linear',
                x: 0,
                y: 0,
                x2: 1,
                y2: 1,
                colorStops: [
                  { offset: 0, color: withAlpha(tokens.primary, 0.4) },
                  { offset: 1, color: withAlpha(tokens.ai, 0.22) },
                ],
              },
            },
          },
        ],
      },
    ],
  }

  radarInstance.setOption(option, true)
}

function disposeRadar(): void {
  radarInstance?.dispose()
  radarInstance = null
}

watch([() => props.radarDims, () => props.canRenderRadar], () => {
  void nextTick(() => {
    if (props.canRenderRadar) renderRadarChart()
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
  radarResizeObserver = new ResizeObserver(() => {
    radarInstance?.resize()
  })
  void nextTick(() => renderRadarChart())
})

onUnmounted(() => {
  radarResizeObserver?.disconnect()
  radarResizeObserver = null
  disposeRadar()
})
</script>

<template>
  <div class="radar-wrap">
    <div v-if="canRenderRadar" ref="radarChartRef" class="radar-box" />
    <div v-else class="radar-box radar-box--empty">
      <p>这份报告的维度评分不足三项，画不出能力分布图。</p>
      <p class="radar-box__hint">左侧的分项得分仍然有效。</p>
    </div>
  </div>
</template>

<style scoped>
.radar-wrap {
  width: 100%;
}
.radar-box {
  width: 100%;
  height: 280px;
}
.radar-box--empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--mf-space-6);
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
  text-align: center;
}
.radar-box__hint {
  margin: var(--mf-space-1) 0 0;
  color: var(--mf-text-quaternary);
}
</style>
