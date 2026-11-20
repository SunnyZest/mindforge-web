<script setup lang="ts">
import { Aim } from '@element-plus/icons-vue'
import { computed, onMounted, ref, watch } from 'vue'

import {
  BizError,
  formatDateTime,
  type ResumeJobAnalysisVO,
  type ResumeVO,
} from '@mindforge/shared'

import { resumeApi } from '@/api/resume'
import AiThinkingStream from '@/components/AiThinkingStream.vue'
import { useAiTask } from '@/composables/useAiTask'
import { useJobMatchScore } from '../composables/useJobMatchScore'
import ResumeMatchRadarChart from './ResumeMatchRadarChart.vue'
import ResumeMatchVerdictList from './ResumeMatchVerdictList.vue'

const props = defineProps<{
  jobId: string
  jobTitle: string
  jobParsed: boolean
}>()

// ---------- 简历列表与选择 ----------
const resumes = ref<ResumeVO[]>([])
const loadingResumes = ref(false)
const selectedResumeId = ref('')

// ---------- 匹配分析结果 ----------
const analysis = ref<ResumeJobAnalysisVO | null>(null)
const loadingAnalysis = ref(false)

const taskKey = computed(() => `job-match:${selectedResumeId.value}:${props.jobId}`)
const { running, elapsed, result: cachedResult, start: startAiTask } = useAiTask<ResumeJobAnalysisVO>(taskKey)

watch(
  cachedResult,
  (val) => {
    if (val && !analysis.value) {
      analysis.value = val
    }
  },
  { immediate: true },
)

const { activeTab, sortedItems, countByVerdict, radarDimensions } = useJobMatchScore({
  analysis,
})

const selectedResume = computed(() =>
  resumes.value.find((r) => String(r.id) === String(selectedResumeId.value)),
)

/** 是否具备分析前置条件 */
const canAnalyze = computed(() => {
  if (!selectedResume.value) return false
  return props.jobParsed && selectedResume.value.parseStatus === 'SUCCESS'
})

/** 前置未满足原因提示 */
const analyzeDisabledReason = computed(() => {
  if (!selectedResumeId.value) return '请先选择一份简历'
  if (!props.jobParsed) return '请先解析本职位 JD'
  if (selectedResume.value?.parseStatus !== 'SUCCESS') return '所选简历尚未解析完成'
  return ''
})

function fail(e: unknown, fallback: string): void {
  ElMessage.error(e instanceof BizError ? e.message : fallback)
}

async function loadResumes(): Promise<void> {
  loadingResumes.value = true
  try {
    const data = await resumeApi.page({ page: 1, pageSize: 50 })
    resumes.value = data.records
    const parsedOne = data.records.find((r) => r.parseStatus === 'SUCCESS')
    if (parsedOne) {
      selectedResumeId.value = String(parsedOne.id)
    } else if (data.records.length > 0) {
      selectedResumeId.value = String(data.records[0].id)
    }
  } catch (e) {
    fail(e, '加载简历列表失败')
  } finally {
    loadingResumes.value = false
  }
}

async function loadAnalysis(): Promise<void> {
  if (!selectedResumeId.value || !props.jobId) {
    analysis.value = null
    return
  }

  loadingAnalysis.value = true
  try {
    analysis.value = await resumeApi.getMatch({
      resumeId: selectedResumeId.value,
      jobId: props.jobId,
    })
  } catch (e) {
    if (e instanceof BizError && e.code === 40413) {
      // 40413 表示尚未进行过匹配分析，属于正常空状态
      analysis.value = null
    } else {
      fail(e, '查询匹配历史失败')
    }
  } finally {
    loadingAnalysis.value = false
  }
}

/** 触发 AI 岗位匹配分析（全局后台任务接管，100~200 秒可切走浏览） */
async function onStartMatch(): Promise<void> {
  if (!canAnalyze.value) {
    ElMessage.warning(analyzeDisabledReason.value)
    return
  }

  try {
    const res = await startAiTask(
      `岗位匹配分析（${props.jobTitle || '目标岗位'}）`,
      () =>
        resumeApi.match({
          resumeId: selectedResumeId.value,
          jobId: props.jobId,
        }),
      { path: `/jobs/${props.jobId}` },
      'match',
    )
    if (res) {
      analysis.value = res
      ElMessage.success('匹配分析完成')
    }
  } catch (e) {
    fail(e, '岗位匹配分析失败，请稍后重试')
  }
}

watch(selectedResumeId, () => {
  void loadAnalysis()
})

onMounted(async () => {
  await loadResumes()
  if (selectedResumeId.value) {
    await loadAnalysis()
  }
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
      <!-- 概览总结区 -->
      <section class="summary-card">
        <div class="summary-top">
          <div class="summary-head">
            <div class="score-badge">
              <span class="score-num">{{ analysis.overallScore }}</span>
              <span class="score-label">匹配参考分</span>
            </div>
            <div class="summary-text-wrap">
              <div class="summary-title-row">
                <span class="summary-title">综合判定摘要</span>
                <span class="time-hint">分析于 {{ formatDateTime(analysis.createdAt) }}</span>
              </div>
              <p class="summary-desc">{{ analysis.summary }}</p>
            </div>
          </div>

          <!-- 雷达图展示 -->
          <div class="summary-radar">
            <ResumeMatchRadarChart
              :dimensions="radarDimensions"
              :score="analysis.overallScore"
            />
          </div>
        </div>

        <!-- 技能与经历快速对比 -->
        <div class="matrix-grid">
          <!-- 技能 -->
          <div class="matrix-col">
            <h4 class="matrix-title">技能对齐</h4>
            <div class="tag-group">
              <span class="group-label group-label--ok">已匹配:</span>
              <div v-if="analysis.matchedSkills.length" class="chips">
                <el-tag
                  v-for="s in analysis.matchedSkills"
                  :key="s"
                  type="success"
                  size="small"
                  effect="plain"
                >
                  {{ s }}
                </el-tag>
              </div>
              <span v-else class="text-none">无明确匹配</span>
            </div>
            <div class="tag-group">
              <span class="group-label group-label--gap">缺失项:</span>
              <div v-if="analysis.missingSkills.length" class="chips">
                <el-tag
                  v-for="s in analysis.missingSkills"
                  :key="s"
                  type="danger"
                  size="small"
                  effect="plain"
                >
                  {{ s }}
                </el-tag>
              </div>
              <span v-else class="text-none">无显著技能缺口</span>
            </div>
          </div>

          <!-- 经历 -->
          <div class="matrix-col">
            <h4 class="matrix-title">经验对齐</h4>
            <div class="tag-group">
              <span class="group-label group-label--ok">符合经验:</span>
              <ul v-if="analysis.matchedExperience.length" class="exp-list">
                <li v-for="(e, i) in analysis.matchedExperience" :key="i">{{ e }}</li>
              </ul>
              <span v-else class="text-none">未体现对应经验</span>
            </div>
            <div class="tag-group">
              <span class="group-label group-label--gap">不足经验:</span>
              <ul v-if="analysis.missingExperience.length" class="exp-list exp-list--gap">
                <li v-for="(e, i) in analysis.missingExperience" :key="i">{{ e }}</li>
              </ul>
              <span v-else class="text-none">经历整体符合</span>
            </div>
          </div>
        </div>
      </section>

      <!-- 五类结论逐条分析 -->
      <ResumeMatchVerdictList
        v-model:active-tab="activeTab"
        :items="sortedItems"
        :count-by-verdict="countByVerdict"
      />

      <!-- 宏观提升建议 -->
      <section v-if="analysis.suggestions.length" class="suggestions-box">
        <h4 class="suggestions-title">针对本岗位的投递建议</h4>
        <ul class="suggestions-list">
          <li v-for="(s, i) in analysis.suggestions" :key="i">{{ s }}</li>
        </ul>
      </section>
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

/* 报告主体 */
.report-body {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-5);
  margin-top: var(--mf-space-4);
}

.summary-card {
  padding: var(--mf-space-4);
  background-color: var(--mf-bg-subtle);
  border-radius: var(--mf-radius-md);
  border: 1px solid var(--mf-glass-border-soft);
}

.summary-top {
  display: grid;
  grid-template-columns: 1fr 280px;
  gap: var(--mf-space-4);
  align-items: center;
  margin-bottom: var(--mf-space-4);
}

@media (max-width: 960px) {
  .summary-top {
    grid-template-columns: 1fr;
  }
}

.summary-head {
  display: flex;
  gap: var(--mf-space-4);
  align-items: flex-start;
}

.score-badge {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 80px;
  padding: var(--mf-space-2);
  background-color: var(--mf-bg-surface);
  border: 1px solid var(--mf-primary);
  border-radius: var(--mf-radius-md);
}

.score-num {
  font-size: var(--mf-font-xl);
  font-weight: var(--mf-weight-bold);
  color: var(--mf-primary);
  line-height: 1;
}

.score-label {
  margin-top: var(--mf-space-1);
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.summary-text-wrap {
  flex: 1;
}

.summary-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--mf-space-1);
}

.summary-title {
  font-weight: var(--mf-weight-medium);
}

.time-hint {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.summary-desc {
  margin: 0;
  font-size: var(--mf-font-sm);
  line-height: 1.6;
  color: var(--mf-text-secondary);
}

.summary-radar {
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 技能与经历对比 */
.matrix-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: var(--mf-space-4);
  padding-top: var(--mf-space-3);
  border-top: 1px dashed var(--mf-glass-border-soft);
}

.matrix-title {
  margin: 0 0 var(--mf-space-2);
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
}

.tag-group {
  display: flex;
  gap: var(--mf-space-2);
  align-items: flex-start;
  margin-bottom: var(--mf-space-2);
}

.group-label {
  flex: none;
  font-size: var(--mf-font-xs);
  font-weight: var(--mf-weight-medium);
}

.group-label--ok {
  color: var(--mf-success);
}

.group-label--gap {
  color: var(--mf-danger);
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-1);
}

.text-none {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.exp-list {
  margin: 0;
  padding-left: var(--mf-space-4);
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
}

.exp-list--gap {
  color: var(--mf-danger);
}

/* 总体建议 */
.suggestions-box {
  padding: var(--mf-space-4);
  background-color: var(--mf-bg-subtle);
  border-radius: var(--mf-radius-md);
}

.suggestions-title {
  margin: 0 0 var(--mf-space-2);
  font-size: var(--mf-font-sm);
  font-weight: var(--mf-weight-medium);
}

.suggestions-list {
  margin: 0;
  padding-left: var(--mf-space-4);
  font-size: var(--mf-font-xs);
  line-height: 1.7;
  color: var(--mf-text-secondary);
}
</style>
