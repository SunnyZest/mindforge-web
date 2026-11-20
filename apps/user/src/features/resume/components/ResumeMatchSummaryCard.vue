<script setup lang="ts">
import { formatDateTime, type ResumeJobAnalysisVO } from '@mindforge/shared'
import type { RadarDimension } from '../composables/useJobMatchScore'
import ResumeMatchRadarChart from './ResumeMatchRadarChart.vue'

defineProps<{
  analysis: ResumeJobAnalysisVO
  radarDimensions: RadarDimension[]
}>()
</script>

<template>
  <div class="match-summary-wrap">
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

    <!-- 宏观提升建议 -->
    <section v-if="analysis.suggestions.length" class="suggestions-box">
      <h4 class="suggestions-title">针对本岗位的投递建议</h4>
      <ul class="suggestions-list">
        <li v-for="(s, i) in analysis.suggestions" :key="i">{{ s }}</li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.match-summary-wrap {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-4);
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
