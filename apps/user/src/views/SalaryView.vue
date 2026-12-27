<script setup lang="ts">
import { TrendCharts } from '@element-plus/icons-vue'

import SalaryHistoryTable from '@/features/salary/components/SalaryHistoryTable.vue'
import SalaryResultPanel from '@/features/salary/components/SalaryResultPanel.vue'
import { useSalaryEstimate } from '@/features/salary/composables/useSalaryEstimate'
import { COMPANY_OPTIONS, EDUCATION_OPTIONS } from '@/features/salary/salaryMeta'

/**
 * 薪酬测算（AI 参考区间）页面：表单 + 结果 + 历史。
 * 状态与请求在 features/salary/composables/useSalaryEstimate，
 * 结果与历史分别由 SalaryResultPanel / SalaryHistoryTable 展示。
 */
const {
  form,
  currentSalaryWan,
  loading,
  result,
  history,
  historyTotal,
  historyPage,
  historyLoading,
  estimate,
  loadHistory,
  showHistory,
} = useSalaryEstimate()
</script>

<template>
  <div class="page">
    <header v-reveal="{ duration: 480 }" class="page__head">
      <div>
        <h2 class="page__title">薪酬测算</h2>
        <p class="page__desc">
          AI 估算的参考区间，不是市场行情，不建议直接用于谈薪。
        </p>
      </div>
    </header>

    <el-card v-reveal="{ delay: 60, duration: 500 }" class="page__card" shadow="never">
      <el-form :model="form" label-width="88px" @submit.prevent>
        <el-row :gutter="16">
          <el-col :xs="24" :sm="12" :md="8">
            <el-form-item label="城市" required>
              <el-input v-model="form.city" placeholder="如：杭州" maxlength="64" />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="8">
            <el-form-item label="岗位" required>
              <el-input v-model="form.position" placeholder="如：Java 后端开发" maxlength="128" />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="8">
            <el-form-item label="工作年限" required>
              <el-input-number v-model="form.yearsOfExperience" :min="0" :max="40" />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="8">
            <el-form-item label="学历">
              <el-select v-model="form.education" placeholder="可不填" clearable>
                <el-option v-for="e in EDUCATION_OPTIONS" :key="e" :label="e" :value="e" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="8">
            <el-form-item label="公司类型">
              <el-select v-model="form.companyType" placeholder="可不填" clearable>
                <el-option v-for="c in COMPANY_OPTIONS" :key="c" :label="c" :value="c" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="8">
            <el-form-item label="当前年包">
              <el-input-number
                v-model="currentSalaryWan"
                :min="0"
                :max="1000"
                :precision="1"
                :step="1"
                placeholder="万元"
              />
              <span class="form__unit">万元</span>
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="技术栈">
              <el-select
                v-model="form.skills"
                multiple
                filterable
                allow-create
                default-first-option
                :multiple-limit="20"
                placeholder="输入后回车添加，如 Java、Flink"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>

        <div class="form__actions">
          <el-button type="primary" :loading="loading" @click="estimate">
            <el-icon><TrendCharts /></el-icon>
            开始估算
          </el-button>
          <span class="form__hint">同参数 7 天内直接复用上次结果</span>
        </div>
      </el-form>
    </el-card>

    <el-card
      v-if="result"
      v-loading="loading"
      v-reveal="{ delay: 40, duration: 520, beam: true }"
      class="page__card"
      shadow="never"
    >
      <SalaryResultPanel :result="result" />
    </el-card>

    <el-card class="page__card" shadow="never">
      <SalaryHistoryTable
        :history="history"
        :total="historyTotal"
        :page="historyPage"
        :loading="historyLoading"
        @page-change="loadHistory"
        @select="showHistory"
      />
    </el-card>
  </div>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-6);
  max-width: 1240px;
  margin: 0 auto;
}

.page__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--mf-space-4);
}

.page__title {
  margin: 0 0 var(--mf-space-1);
  font-size: var(--mf-font-xl);
  font-weight: var(--mf-weight-semibold);
  letter-spacing: -0.02em;
}

.page__desc {
  margin: 0;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
  line-height: 1.6;
  max-width: 720px;
}

.page__card {
  flex: none;
}

.page__card :deep(.el-card__body) {
  padding: var(--mf-space-4) 0;
}

.form__unit {
  margin-left: 8px;
  font-size: var(--mf-font-xs, 12px);
  color: var(--mf-text-tertiary);
}

.form__actions {
  display: flex;
  align-items: center;
  gap: var(--mf-space-3, 12px);
}

.form__hint {
  font-size: var(--mf-font-xs, 12px);
  color: var(--mf-text-tertiary);
}
</style>
