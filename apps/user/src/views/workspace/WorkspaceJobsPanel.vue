<script setup lang="ts">
import { ArrowRight, Briefcase, Plus } from '@element-plus/icons-vue'
import type { JobKanbanCardVO } from '@mindforge/shared'

import { STAGE_SHORT, STAGE_TONE } from './useWorkspaceDashboard'

defineProps<{
  loading: boolean
  jobs: JobKanbanCardVO[]
  activeCount: number
  formatNext: (iso: string | null) => string
  monogram: (job: JobKanbanCardVO) => string
  logoStyle: (job: JobKanbanCardVO) => Record<string, string>
}>()

const emit = defineEmits<{
  go: [path: string]
}>()
</script>

<template>
  <section v-reveal="{ delay: 140, duration: 540 }" class="ws-panel">
    <header class="ws-panel__head">
      <div class="ws-panel__title">
        <h2>正在推进</h2>
        <span>{{ activeCount }}</span>
      </div>
      <button type="button" class="ws-text-link" @click="emit('go', '/jobs?view=kanban')">
        查看看板
        <el-icon><ArrowRight /></el-icon>
      </button>
    </header>

    <div v-if="loading" class="ws-rows">
      <div v-for="i in 3" :key="i" class="ws-row-skeleton" />
    </div>

    <div v-else-if="jobs.length" class="ws-rows">
      <button
        v-for="job in jobs"
        :key="job.id"
        type="button"
        class="ws-job"
        @click="emit('go', `/jobs/${job.id}`)"
      >
        <span class="ws-job__logo" :style="logoStyle(job)">
          {{ monogram(job) }}
        </span>
        <span class="ws-job__body">
          <span class="ws-job__title">{{ job.title }}</span>
          <span class="ws-job__meta">
            {{ job.companyName || '未填写公司' }}
            <template v-if="job.location"> · {{ job.location }}</template>
          </span>
        </span>
        <span class="ws-tag" :class="`ws-tag--${STAGE_TONE[job.applicationStage]}`">
          {{ STAGE_SHORT[job.applicationStage] }}
        </span>
        <span class="ws-job__next">{{ formatNext(job.nextActionAt) }}</span>
        <el-icon class="ws-job__arrow"><ArrowRight /></el-icon>
      </button>
    </div>

    <button v-else type="button" class="ws-empty" @click="emit('go', '/jobs')">
      <span class="ws-empty__icon"
        ><el-icon><Briefcase /></el-icon
      ></span>
      <span class="ws-empty__body">
        <span class="ws-empty__title">还没有目标职位</span>
        <span class="ws-empty__desc">添加一个岗位，首页会开始记录投递进度。</span>
      </span>
      <el-icon class="ws-empty__plus"><Plus /></el-icon>
    </button>
  </section>
</template>