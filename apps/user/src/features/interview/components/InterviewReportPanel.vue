<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'

import * as echarts from 'echarts/core'
import { RadarChart } from 'echarts/charts'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([RadarChart, CanvasRenderer])

import {
  formatDateTime,
  getGlassTooltipOption,
  type InterviewQuestionVO,
  type InterviewReportVO,
} from '@mindforge/shared'

import InterviewAnalysisView from '@/features/interview/components/InterviewAnalysisView.vue'
import { useThemeStore } from '@/stores/theme'
import { renderMarkdown } from '@/utils/markdown'

const props = defineProps<{
  report: InterviewReportVO | null
  questions: InterviewQuestionVO[]
  radarDims: { name: string; value: number }[]
  canRenderRadar: boolean
  generating: boolean
}>()

const emit = defineEmits<{
  (e: 'generate-report'): void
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

function disposeRadar(): void {
  radarInstance?.dispose()
  radarInstance = null
}

watch([() => props.report, () => props.canRenderRadar], () => {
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
  <div class="report">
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
              <div class="scores__sub">
                <div v-for="d in radarDims" :key="d.name" class="scores__item">
                  <span class="scores__n">{{ d.value }}</span>
                  <span class="scores__t">{{ d.name }}</span>
                </div>
              </div>
            </div>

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

      <!-- 逐题回顾 -->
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

    <!-- 报告尚未生成好 -->
    <section v-else class="pane pane--center">
      <h2 class="pane__title">报告还没生成好</h2>
      <p class="pane__text">可以重新生成一次。</p>
      <el-button
        type="primary"
        :loading="generating"
        :disabled="generating"
        @click="emit('generate-report')"
      >
        生成报告
      </el-button>
    </section>
  </div>
</template>

<style scoped>
.report {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-4);
}

.pane {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-4);
  padding: var(--mf-space-6);
  background-color: var(--mf-glass-card);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-xl);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.03);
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

.scores__t {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.scores__note {
  margin: var(--mf-space-3) 0 0;
  font-size: var(--mf-font-xs);
  line-height: 1.7;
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

.q__no {
  font-size: var(--mf-font-xs);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-primary-text);
}

.score {
  padding: 0 var(--mf-space-2);
  font-size: var(--mf-font-xs);
  color: var(--mf-primary-text);
  background-color: var(--mf-primary-subtle);
  border-radius: var(--mf-radius-pill);
}

.q__text--sm {
  font-size: var(--mf-font-sm);
  font-weight: 400;
}

.block__text--sm {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}
</style>
