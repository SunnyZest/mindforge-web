<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'

import WorkspaceHeader from './workspace/WorkspaceHeader.vue'
import WorkspaceJobsPanel from './workspace/WorkspaceJobsPanel.vue'
import WorkspaceMetrics from './workspace/WorkspaceMetrics.vue'
import WorkspacePipeline from './workspace/WorkspacePipeline.vue'
import WorkspaceQuickLinks from './workspace/WorkspaceQuickLinks.vue'
import WorkspaceSchedulePanel from './workspace/WorkspaceSchedulePanel.vue'
import WorkspaceStartCard from './workspace/WorkspaceStartCard.vue'
import WorkspaceTodayActions from './workspace/WorkspaceTodayActions.vue'
import WorkspaceTrendPanel from './workspace/WorkspaceTrendPanel.vue'
import { useWorkspaceDashboard } from './workspace/useWorkspaceDashboard'

import './workspace/workspace.css'

const router = useRouter()

const {
  loading,
  loadFailed,
  retrying,
  stats,
  growth,
  recentJobs,
  activeCount,
  schedule,
  userName,
  greeting,
  todayText,
  currentAiMeta,
  quotaWarnings,
  pipelineSteps,
  conversionRate,
  formatNext,
  formatEventAt,
  monogram,
  logoStyle,
  retryLoad,
} = useWorkspaceDashboard()

function go(path: string): void {
  void router.push(path)
}

function askAgent(): void {
  void router.push({ path: '/chat', query: { agent: '1' } })
}

function startByUpload(): void {
  void router.push('/resumes')
}

/** 完全冷启动（注册后的第一屏）：还没有任何简历、职位、面试、Offer 数据 */
const isColdStart = computed(
  () =>
    !loading.value &&
    stats.resumeCount === 0 &&
    stats.totalTracked === 0 &&
    stats.totalAnswered === 0 &&
    stats.offerCount === 0,
)
</script>

<template>
  <div class="workspace-page">
    <div class="ws-shell">
      <WorkspaceHeader
        :today-text="todayText"
        :current-ai-meta="currentAiMeta"
        :greeting="greeting"
        :user-name="userName"
        :upcoming-schedule-count="stats.upcomingScheduleCount"
        :weak-count="stats.weakCount"
        :load-failed="loadFailed"
        :loading="loading"
        :retrying="retrying"
        :quota-warnings="quotaWarnings"
        @retry="retryLoad"
        @interviews="go('/interviews')"
        @ask-agent="askAgent"
      />

      <WorkspaceStartCard v-if="isColdStart" @chat="askAgent" @upload="startByUpload" />

      <WorkspaceMetrics :stats="stats" :conversion-rate="conversionRate" @go="go" />

      <div class="ws-layout">
        <div class="ws-main">
          <WorkspaceJobsPanel
            :loading="loading"
            :jobs="recentJobs"
            :active-count="activeCount"
            :format-next="formatNext"
            :monogram="monogram"
            :logo-style="logoStyle"
            @go="go"
          />

          <WorkspacePipeline :steps="pipelineSteps" @go="go" />

          <WorkspaceTrendPanel :growth="growth" @go="go" />
        </div>

        <aside class="ws-side">
          <section v-reveal="{ delay: 180, duration: 540 }" class="ws-panel ws-panel--today">
            <WorkspaceTodayActions :stats="stats" :loading="loading" />
          </section>

          <WorkspaceSchedulePanel
            :loading="loading"
            :events="schedule"
            :format-event-at="formatEventAt"
            @go="go"
          />

          <WorkspaceQuickLinks @go="go" @ask-agent="askAgent" />
        </aside>
      </div>
    </div>
  </div>
</template>