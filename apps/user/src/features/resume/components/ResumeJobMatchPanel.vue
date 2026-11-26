<script setup lang="ts">
import { Aim } from '@element-plus/icons-vue'
import { toRef } from 'vue'

import AiThinkingStream from '@/components/AiThinkingStream.vue'
import { useJobMatchScore } from '../composables/useJobMatchScore'
import { useResumeJobMatchSession } from '../composables/useResumeJobMatchSession'
import ResumeMatchSummaryCard from './ResumeMatchSummaryCard.vue'
import ResumeMatchVerdictList from './ResumeMatchVerdictList.vue'

const props = defineProps<{
  jobId: string
  jobTitle: string
  jobParsed: boolean
}>()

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

    <!-- AI 深度思考推理流可视化（CoT 步骤链 + 实时打字机推演） -->
    <AiThinkingStream
      v-if="running || analysis"
      :running="running"
      :elapsed="elapsed"
      mode="match"
      :show-completed-summary="true"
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
</style>
