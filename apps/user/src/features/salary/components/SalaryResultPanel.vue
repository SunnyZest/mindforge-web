<script setup lang="ts">
import { InfoFilled } from '@element-plus/icons-vue'
import { computed } from 'vue'

import type { SalaryEstimateVO } from '@mindforge/shared'

import { CONFIDENCE_META, moneyK, moneyWan } from '../salaryMeta'

/**
 * 薪酬估算结果：三档区间（P50 / P75 / P90）+ 置信度 + 估算依据 / 加减分项 + 免责声明。
 * 置信度与免责声明必须始终显示，不折叠、不藏进 tooltip。
 */
const props = defineProps<{
  result: SalaryEstimateVO
}>()

const confidence = computed(() =>
  props.result.confidence ? CONFIDENCE_META[props.result.confidence] : null,
)
</script>

<template>
  <div class="result__head">
    <div>
      <h3 class="result__title">
        {{ result.city }} · {{ result.position }} · {{ result.yearsOfExperience }} 年
      </h3>
      <p class="result__sub">
        <span v-if="result.education">{{ result.education }}</span>
        <span v-if="result.companyType"> · {{ result.companyType }}</span>
        <span v-if="result.monthsPerYear"> · 按 {{ result.monthsPerYear }} 个月估算</span>
      </p>
    </div>
    <el-tag v-if="confidence" :type="confidence.type" effect="plain" size="large">
      可信度：{{ confidence.label }}
    </el-tag>
  </div>

  <div class="ranges">
    <div v-for="p in ['50', '75', '90']" :key="p" class="range">
      <div class="range__label">P{{ p }}</div>
      <div class="range__monthly">
        {{
          moneyK(
            p === '50' ? result.monthlyP50 : p === '75' ? result.monthlyP75 : result.monthlyP90,
          )
        }}
        <span class="range__unit">/ 月</span>
      </div>
      <div class="range__annual">
        年包
        {{
          moneyWan(p === '50' ? result.annualP50 : p === '75' ? result.annualP75 : result.annualP90)
        }}
      </div>
    </div>
  </div>

  <p v-if="confidence" class="result__confidence">{{ confidence.hint }}</p>

  <div class="notes">
    <div class="notes__block">
      <h4 class="notes__title">估算依据</h4>
      <ul class="notes__list">
        <li v-for="(b, i) in result.basis" :key="`b-${i}`">{{ b }}</li>
        <li v-if="!result.basis.length" class="notes__empty">模型没有给出具体依据</li>
      </ul>
    </div>
    <div class="notes__block">
      <h4 class="notes__title">加减分项</h4>
      <ul class="notes__list">
        <li v-for="(f, i) in result.factors" :key="`f-${i}`">{{ f }}</li>
        <li v-if="!result.factors.length" class="notes__empty">没有额外的加减分项</li>
      </ul>
    </div>
  </div>

  <el-alert
    v-if="result.caveat"
    class="result__caveat"
    type="info"
    :closable="false"
    show-icon
  >
    <template #icon>
      <el-icon><InfoFilled /></el-icon>
    </template>
    {{ result.caveat }}
  </el-alert>
</template>

<style scoped>
.result__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--mf-space-3, 12px);
  margin-bottom: var(--mf-space-4, 16px);
}

.result__title {
  margin: 0 0 4px;
  font-size: var(--mf-font-md, 15px);
  font-weight: 500;
}

.result__sub {
  margin: 0;
  font-size: var(--mf-font-xs, 12px);
  color: var(--mf-text-tertiary);
}

.ranges {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--mf-space-4);
}

@media (max-width: 720px) {
  .ranges {
    grid-template-columns: 1fr;
  }
}

.range {
  padding: var(--mf-space-4);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-lg);
  background: var(--mf-bg-subtle);
  transition: all var(--mf-duration-fast) var(--mf-ease-out);
}

.range__label {
  font-size: var(--mf-font-xs, 12px);
  color: var(--mf-text-tertiary);
  margin-bottom: 6px;
}

.range__monthly {
  font-size: var(--mf-font-xl, 20px);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--mf-text-primary);
}

.range__unit {
  font-size: var(--mf-font-xs, 12px);
  font-weight: 400;
  color: var(--mf-text-tertiary);
}

.range__annual {
  margin-top: 4px;
  font-size: var(--mf-font-xs, 12px);
  color: var(--mf-text-secondary);
  font-variant-numeric: tabular-nums;
}

.result__confidence {
  margin: var(--mf-space-3, 12px) 0 0;
  font-size: var(--mf-font-xs, 12px);
  color: var(--mf-text-tertiary);
}

.notes {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--mf-space-4, 16px);
  margin-top: var(--mf-space-4, 16px);
}

@media (max-width: 720px) {
  .notes {
    grid-template-columns: 1fr;
  }
}

.notes__title {
  margin: 0 0 6px;
  font-size: var(--mf-font-sm, 13px);
  font-weight: 500;
  color: var(--mf-text-primary);
}

.notes__list {
  margin: 0;
  padding-left: 18px;
  font-size: var(--mf-font-sm, 13px);
  color: var(--mf-text-secondary);
  line-height: 1.7;
}

.notes__empty {
  list-style: none;
  margin-left: -18px;
  color: var(--mf-text-tertiary);
}

.result__caveat {
  margin-top: var(--mf-space-4, 16px);
}
</style>
