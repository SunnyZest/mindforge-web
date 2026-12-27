<script setup lang="ts">
import type { SalaryConfidence, SalaryEstimateVO } from '@mindforge/shared'

import { CONFIDENCE_META, moneyK, moneyWan } from '../salaryMeta'

/**
 * 估算历史表格：点击行回看上一条结果，底部分页。
 * 回看只是把结果切过去，不会重新调估算接口。
 */
defineProps<{
  history: SalaryEstimateVO[]
  total: number
  page: number
  loading: boolean
}>()

const emit = defineEmits<{
  'page-change': [page: number]
  select: [item: SalaryEstimateVO]
}>()

function onRowClick(row: unknown): void {
  emit('select', row as SalaryEstimateVO)
}
</script>

<template>
  <div class="history__head">
    <h3 class="history__title">估算历史</h3>
  </div>

  <el-table
    v-loading="loading"
    :data="history"
    size="small"
    @row-click="onRowClick"
  >
    <el-table-column label="时间" width="170">
      <template #default="{ row }">{{ row.createdAt }}</template>
    </el-table-column>
    <el-table-column prop="city" label="城市" width="100" />
    <el-table-column prop="position" label="岗位" min-width="160" />
    <el-table-column label="年限" width="80">
      <template #default="{ row }">{{ row.yearsOfExperience }} 年</template>
    </el-table-column>
    <el-table-column label="月薪 P50" width="110">
      <template #default="{ row }">{{ moneyK(row.monthlyP50) }}</template>
    </el-table-column>
    <el-table-column label="年包 P50" width="120">
      <template #default="{ row }">{{ moneyWan(row.annualP50) }}</template>
    </el-table-column>
    <el-table-column label="可信度" width="100">
      <template #default="{ row }">
        <el-tag
          v-if="row.confidence"
          :type="CONFIDENCE_META[row.confidence as SalaryConfidence].type"
          size="small"
          effect="plain"
        >
          {{ CONFIDENCE_META[row.confidence as SalaryConfidence].label }}
        </el-tag>
        <span v-else>--</span>
      </template>
    </el-table-column>
  </el-table>

  <div class="page__pager">
    <el-pagination
      layout="total, prev, pager, next"
      :total="total"
      :page-size="10"
      :current-page="page"
      @current-change="emit('page-change', $event)"
    />
  </div>
</template>

<style scoped>
.history__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: var(--mf-space-3, 12px);
}

.history__title {
  margin: 0;
  font-size: var(--mf-font-md, 15px);
  font-weight: 500;
}

.page__pager {
  display: flex;
  justify-content: flex-end;
  margin-top: var(--mf-space-3, 12px);
}
</style>
