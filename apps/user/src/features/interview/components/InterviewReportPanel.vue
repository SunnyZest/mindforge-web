<script setup lang="ts">
import {
  formatDateTime,
  type InterviewQuestionVO,
  type InterviewReportVO,
} from '@mindforge/shared'
import { ArrowRight, Document, Microphone, Notebook, Share } from '@element-plus/icons-vue'
import { ref, type Component } from 'vue'
import { useRouter } from 'vue-router'
import { renderMarkdown } from '@/utils/markdown'
import InterviewQuestionReviewList from './InterviewQuestionReviewList.vue'
import InterviewReportRadar from './InterviewReportRadar.vue'
import ShareReportDialog from './ShareReportDialog.vue'

defineProps<{
  report: InterviewReportVO | null
  questions: InterviewQuestionVO[]
  radarDims: { name: string; value: number }[]
  canRenderRadar: boolean
  generating: boolean
  interviewTitle?: string
}>()

const emit = defineEmits<{
  (e: 'generate-report'): void
}>()

const router = useRouter()
const shareVisible = ref(false)

const nextActions: Array<{ title: string; path: string; icon: Component }> = [
  { title: '重练本次失分题', path: '/interviews?view=mistakes', icon: Notebook },
  { title: '再练一场', path: '/interviews', icon: Microphone },
  { title: '按建议改简历', path: '/resumes', icon: Document },
]
</script>

<template>
  <div class="report">
    <template v-if="report">
      <section class="pane mf-glass-card-interactive">
        <div class="pane__head">
          <h2 class="pane__title">全景能力诊断与总评</h2>
          <el-button :icon="Share" @click="shareVisible = true">生成分享卡片</el-button>
        </div>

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
              综合分仅用于自我对比，不代表招聘方评价。
            </p>

            <div
              v-if="report.reportText"
              class="report__text md"
              v-html="renderMarkdown(report.reportText)"
            />
            <p class="report__time">评估生成于 {{ formatDateTime(report.createdAt) }}</p>
          </div>

          <div class="report-overview-right">
            <InterviewReportRadar
              :radar-dims="radarDims"
              :can-render-radar="canRenderRadar"
            />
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

      <section class="pane">
        <h2 class="pane__title">接下来</h2>
        <div class="next-actions">
          <button
            v-for="a in nextActions"
            :key="a.title"
            type="button"
            class="next-action"
            @click="router.push(a.path)"
          >
            <el-icon><component :is="a.icon" /></el-icon>
            <span class="next-action__title">{{ a.title }}</span>
            <el-icon class="next-action__arrow"><ArrowRight /></el-icon>
          </button>
        </div>
      </section>

      <!-- 逐题回顾子组件 -->
      <InterviewQuestionReviewList :questions="questions" />

      <ShareReportDialog
        v-model="shareVisible"
        :report="report"
        :interview-title="interviewTitle"
      />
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
  padding: var(--mf-space-4) 0;
}

.pane--center {
  align-items: center;
  padding: var(--mf-space-8);
  text-align: center;
}

.pane__head {
  display: flex;
  gap: var(--mf-space-3);
  align-items: center;
  justify-content: space-between;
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
  gap: var(--mf-space-3);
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
  align-items: flex-start;
}

.scores__value {
  font-size: var(--mf-font-2xl);
  font-weight: var(--mf-weight-bold);
  color: var(--mf-primary);
  line-height: 1.1;
}

.scores__label {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.scores__sub {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-4);
}

.scores__item {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 48px;
}

.scores__n {
  font-size: var(--mf-font-md);
  font-weight: var(--mf-weight-bold);
  color: var(--mf-text-primary);
}

.scores__t {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.scores__note {
  margin: 0;
  font-size: var(--mf-font-xs);
  line-height: 1.6;
  color: var(--mf-text-tertiary);
}

.report__text {
  margin-top: var(--mf-space-2);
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

@media (width <= 880px) {
  .cols {
    grid-template-columns: 1fr;
  }
}

.points {
  margin: 0;
  padding-left: var(--mf-space-4);
  font-size: var(--mf-font-sm);
  line-height: 1.8;
  color: var(--mf-text-secondary);
}

.points--ok {
  color: var(--mf-success);
}

.points--warn {
  color: var(--mf-warning);
}

.next-actions {
  display: flex;
  flex-direction: column;
}

.next-action {
  display: flex;
  align-items: center;
  gap: var(--mf-space-2);
  padding: 10px 0;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-primary);
  text-align: left;
  background: none;
  border: none;
  border-bottom: 1px solid var(--mf-border-soft);
  cursor: pointer;
  transition: color 0.18s ease;
}

.next-action:last-child {
  border-bottom: none;
}

.next-action:hover {
  color: var(--mf-primary);
}

.next-action__title {
  flex: 1;
  min-width: 0;
}

.next-action__arrow {
  flex-shrink: 0;
  color: var(--mf-text-tertiary);
}

@media (max-width: 720px) {
  .next-actions {
    grid-template-columns: 1fr;
  }
}
</style>
