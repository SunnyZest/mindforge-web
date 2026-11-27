<script setup lang="ts">
import { Aim, ArrowRight, Briefcase, Document, Microphone } from '@element-plus/icons-vue'
import { toRef, type Component } from 'vue'
import { useRouter } from 'vue-router'

import AiWaitPanel from '@/components/AiWaitPanel.vue'
import { useJobMatchScore } from '../composables/useJobMatchScore'
import { useResumeJobMatchSession } from '../composables/useResumeJobMatchSession'
import ResumeMatchSummaryCard from './ResumeMatchSummaryCard.vue'
import ResumeMatchVerdictList from './ResumeMatchVerdictList.vue'

const props = defineProps<{
  jobId: string
  jobTitle: string
  jobParsed: boolean
}>()

const router = useRouter()

const {
  resumes,
  selectedResumeId,
  analysis,
  loadingAnalysis,
  running,
  elapsed,
  canAnalyze,
  analyzeDisabledReason,
  onStartMatch,
} = useResumeJobMatchSession({
  jobId: props.jobId,
  jobTitle: props.jobTitle,
  jobParsed: toRef(props, 'jobParsed'),
})

const { activeTab, sortedItems, countByVerdict, radarDimensions } = useJobMatchScore({
  analysis,
})

const nextActions: Array<{ title: string; icon: Component; action: () => void }> = [
  {
    title: '去改简历',
    icon: Document,
    action: () => {
      if (selectedResumeId.value) {
        void router.push({ name: 'resume-detail', params: { id: selectedResumeId.value } })
      } else {
        void router.push({ name: 'resumes' })
      }
    },
  },
  {
    title: '去投递看板',
    icon: Briefcase,
    action: () => void router.push('/jobs?view=kanban'),
  },
  {
    title: '练一场面试',
    icon: Microphone,
    action: () => void router.push('/interviews'),
  },
]
</script>

<template>
  <el-card class="match-panel">
    <!-- 面板头部与简历选择 -->
    <header class="match-head">
      <div class="match-head__info">
        <h3 class="match-head__title">
          <el-icon><Aim /></el-icon>
          简历与岗位匹配分析
        </h3>
        <p class="match-head__sub">
          基于大模型进行深度要求对齐，重点排查「真实缺口」与「表达缺口」，拒绝简单打分。
        </p>
      </div>

      <div class="match-head__ctrl">
        <div class="resume-picker">
          <span class="picker-label">分析简历:</span>
          <el-select
            v-model="selectedResumeId"
            placeholder="请选择简历"
            style="width: 200px"
            :disabled="running"
          >
            <el-option
              v-for="r in resumes"
              :key="r.id"
              :label="r.name"
              :value="String(r.id)"
            >
              <div class="resume-option">
                <span>{{ r.name }}</span>
                <el-tag
                  v-if="r.parseStatus !== 'SUCCESS'"
                  size="small"
                  type="info"
                  class="option-tag"
                >
                  未解析
                </el-tag>
              </div>
            </el-option>
          </el-select>
        </div>

        <el-tooltip
          :content="analyzeDisabledReason"
          :disabled="canAnalyze || running"
          placement="top"
        >
          <span>
            <el-button
              type="primary"
              :disabled="!canAnalyze || running"
              :loading="running"
              @click="onStartMatch"
            >
              {{ running ? `分析中 (${elapsed}s)` : analysis ? '重新分析' : '开始匹配分析' }}
            </el-button>
          </span>
        </el-tooltip>
      </div>
    </header>

    <!-- 分析等待：只有真实耗时，不演阶段 -->
    <AiWaitPanel
      v-if="running"
      title="正在分析岗位匹配度"
      detail="逐条比对简历与岗位要求"
      :elapsed="elapsed"
    />

    <!-- 未分析过的引导空状态 -->
    <div v-if="!running && !analysis" class="empty-box">
      <el-empty
        description="暂无匹配分析报告。选择一份已解析的简历，点击「开始匹配分析」即可诊断。"
      />
    </div>

    <!-- 匹配报告主体 -->
    <div v-else-if="analysis" v-loading="loadingAnalysis" class="report-body">
      <!-- 概览总结区与建议 -->
      <ResumeMatchSummaryCard
        :analysis="analysis"
        :radar-dimensions="radarDimensions"
      />

      <!-- 五类结论逐条分析 -->
      <ResumeMatchVerdictList
        v-model:active-tab="activeTab"
        :items="sortedItems"
        :count-by-verdict="countByVerdict"
      />

      <div class="next-actions">
        <button
          v-for="a in nextActions"
          :key="a.title"
          type="button"
          class="next-action"
          @click="a.action()"
        >
          <el-icon><component :is="a.icon" /></el-icon>
          <span class="next-action__title">{{ a.title }}</span>
          <el-icon class="next-action__arrow"><ArrowRight /></el-icon>
        </button>
      </div>
    </div>
  </el-card>
</template>

<style scoped>
.match-panel {
  margin-top: var(--mf-space-5);
  border-radius: var(--mf-radius-lg);
}

.match-head {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-4);
  align-items: center;
  justify-content: space-between;
  padding-bottom: var(--mf-space-4);
  border-bottom: 1px solid var(--mf-glass-border-soft);
}

.match-head__title {
  display: flex;
  gap: var(--mf-space-2);
  align-items: center;
  margin: 0 0 var(--mf-space-1);
  font-size: var(--mf-font-md);
  font-weight: var(--mf-weight-medium);
}

.match-head__sub {
  margin: 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
}

.match-head__ctrl {
  display: flex;
  gap: var(--mf-space-3);
  align-items: center;
}

.resume-picker {
  display: flex;
  gap: var(--mf-space-2);
  align-items: center;
}

.picker-label {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
}

.resume-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.option-tag {
  margin-left: var(--mf-space-2);
}

.empty-box {
  padding: var(--mf-space-6) 0;
}

.report-body {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-5);
  margin-top: var(--mf-space-4);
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
