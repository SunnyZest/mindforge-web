<script setup lang="ts">
import type { OfferStatus, OfferVO } from '@mindforge/shared'

import { STATUS_META } from '../offerMeta'

/**
 * 手机端 Offer 列表：替代表格，避免固定操作列在窄屏遮住状态。
 * 选中态和 5 个上限由页面 composable 统一管理，这里只负责展示与抛事件。
 */
defineProps<{
  rows: OfferVO[]
  selectedIds: string[]
  selectedCount: number
  selectionLimit: number
  loading: boolean
}>()

const emit = defineEmits<{
  'toggle-select': [row: OfferVO]
  detail: [row: OfferVO]
  status: [row: OfferVO, status: OfferStatus]
  create: []
}>()
</script>

<template>
  <div v-loading="loading" class="offer-list">
    <article v-for="row in rows" :key="row.id" class="offer-row">
      <div class="offer-row__head">
        <el-checkbox
          :model-value="selectedIds.includes(row.id)"
          :disabled="!selectedIds.includes(row.id) && selectedCount >= selectionLimit"
          @change="emit('toggle-select', row)"
        />
        <button type="button" class="offer-row__company" @click="emit('detail', row)">
          {{ row.companyName }}
        </button>
        <el-tag :type="STATUS_META[row.status].type" size="small" effect="light">
          {{ STATUS_META[row.status].label }}
        </el-tag>
      </div>

      <div class="offer-row__meta">
        <span>{{ row.positionName || '未填岗位' }}</span>
        <span v-if="row.salaryAnnual != null">{{ row.salaryAnnual }} 万 / 年</span>
      </div>

      <div class="offer-row__actions mf-actions">
        <el-button link @click="emit('detail', row)">详情</el-button>
        <el-button
          v-if="row.status !== 'ACCEPTED'"
          link
          type="primary"
          @click="emit('status', row, 'ACCEPTED')"
        >
          接受
        </el-button>
        <el-button
          v-if="row.status !== 'DECLINED'"
          link
          type="danger"
          @click="emit('status', row, 'DECLINED')"
        >
          拒绝
        </el-button>
      </div>
    </article>

    <el-empty
      v-if="!loading && rows.length === 0"
      class="mf-empty mf-empty--copper"
      description="没有找到匹配的 Offer"
    >
      <el-button type="primary" @click="emit('create')">添加 Offer</el-button>
    </el-empty>
  </div>
</template>

<style scoped>
.offer-list {
  display: flex;
  flex-direction: column;
  min-height: 120px;
}

.offer-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 14px 0;
  border-bottom: 1px solid var(--mf-border-soft);
}

.offer-row:first-child {
  border-top: 1px solid var(--mf-border-soft);
}

.offer-row__head {
  display: flex;
  align-items: center;
  gap: var(--mf-space-2);
  min-width: 0;
}

.offer-row__company {
  flex: 1;
  min-width: 0;
  padding: 0;
  overflow: hidden;
  font-size: var(--mf-font-md);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-primary);
  text-align: left;
  white-space: nowrap;
  text-overflow: ellipsis;
  cursor: pointer;
  background: none;
  border: none;
}

.offer-row__company:active {
  color: var(--mf-primary);
}

.offer-row__meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-2) var(--mf-space-4);
  padding-left: 26px;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.offer-row__actions {
  display: flex;
  gap: var(--mf-space-2);
  justify-content: flex-end;
}

.offer-row__actions :deep(.el-button + .el-button) {
  margin-left: 0;
}
</style>
