<script setup lang="ts">
import { ref } from 'vue'

import type { OfferStatus, OfferVO } from '@mindforge/shared'

import { STATUS_META } from '../offerMeta'

/**
 * 桌面端 Offer 表格（五维评分不进表格，详情里看）。
 *
 * `el-table` 插槽的 row 是组件库的宽类型 `DefaultRow`，直接传给
 * `(row: OfferVO) => void` 会类型不匹配 —— 在组件内统一转一次，
 * 父组件拿到的都是 OfferVO，不用到处写断言。
 */
defineProps<{
  rows: OfferVO[]
  loading: boolean
}>()

const emit = defineEmits<{
  'selection-change': [rows: OfferVO[]]
  detail: [row: OfferVO]
  status: [row: OfferVO, status: OfferStatus]
  create: []
}>()

const tableRef = ref()

function asOffer(row: unknown): OfferVO {
  return row as OfferVO
}

function onSelectionChange(rows: unknown[]): void {
  emit('selection-change', rows.map(asOffer))
}

/** 多选超限时由父组件调用，把刚勾的那一行退回未选中 */
function toggleRowSelection(row: OfferVO, selected: boolean): void {
  tableRef.value?.toggleRowSelection(row, selected)
}

defineExpose({ toggleRowSelection })
</script>

<template>
  <el-table
    ref="tableRef"
    :data="rows"
    v-loading="loading"
    @selection-change="onSelectionChange"
  >
    <el-table-column type="selection" width="40" />

    <el-table-column label="公司" min-width="110" show-overflow-tooltip>
      <template #default="{ row }">
        <span class="cell__company">{{ row.companyName }}</span>
      </template>
    </el-table-column>

    <el-table-column label="岗位" min-width="90" show-overflow-tooltip>
      <template #default="{ row }">{{ row.positionName || '—' }}</template>
    </el-table-column>

    <el-table-column label="年薪" width="64" align="center">
      <template #default="{ row }">
        <span v-if="row.salaryAnnual != null">{{ row.salaryAnnual }} 万</span>
        <span v-else class="cell__muted">—</span>
      </template>
    </el-table-column>

    <el-table-column label="状态" width="72" align="center">
      <template #default="{ row }">
        <el-tag :type="STATUS_META[row.status as OfferStatus].type" size="small" effect="light">
          {{ STATUS_META[row.status as OfferStatus].label }}
        </el-tag>
      </template>
    </el-table-column>

    <el-table-column label="操作" width="200" align="center" fixed="right">
      <template #default="{ row }">
        <div class="cell__actions mf-actions">
          <el-button link @click="emit('detail', asOffer(row))">详情</el-button>
          <el-button
            v-if="row.status !== 'ACCEPTED'"
            link
            type="primary"
            @click="emit('status', asOffer(row), 'ACCEPTED')"
          >
            接受
          </el-button>
          <el-button
            v-if="row.status !== 'DECLINED'"
            link
            type="danger"
            @click="emit('status', asOffer(row), 'DECLINED')"
          >
            拒绝
          </el-button>
        </div>
      </template>
    </el-table-column>

    <template #empty>
      <el-empty description="还没有 Offer，添加两家来对比看看">
        <el-button type="primary" @click="emit('create')">添加 Offer</el-button>
      </el-empty>
    </template>
  </el-table>
</template>

<style scoped>
.cell__company {
  font-weight: 500;
}

/* 表格列宽压得比较紧，单元格左右留白收小，保证状态标签和行操作不被裁 */
.el-table :deep(.cell) {
  padding: 0 8px;
}

.cell__muted {
  color: var(--mf-text-tertiary);
}

.cell__actions {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  white-space: nowrap;
}

.cell__actions :deep(.el-button + .el-button) {
  margin-left: 0;
}
</style>
