<script setup lang="ts">
import type { OfferVO } from '@mindforge/shared'

import { SCORE_HEADS, STATUS_META } from '../offerMeta'

/**
 * Offer 五维评分详情弹窗（表格 / 手机列表里都不放评分列，统一在这里看）。
 * 只负责展示与转发动作；删除确认、编辑状态切换都留在页面 composable 里。
 */
defineProps<{
  modelValue: boolean
  offer: OfferVO | null
}>()

const emit = defineEmits<{
  'update:modelValue': [visible: boolean]
  edit: []
  remove: []
}>()
</script>

<template>
  <el-dialog
    :model-value="modelValue"
    width="min(480px, 92vw)"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template #header>
      <div v-if="offer" class="detail__head">
        <span class="detail__title">{{ offer.companyName }}</span>
        <el-tag :type="STATUS_META[offer.status].type" size="small" effect="light">
          {{ STATUS_META[offer.status].label }}
        </el-tag>
      </div>
    </template>

    <div v-if="offer" class="detail">
      <div class="detail__meta">
        <span>{{ offer.positionName || '未填岗位' }}</span>
        <span v-if="offer.salaryAnnual != null">{{ offer.salaryAnnual }} 万 / 年</span>
      </div>

      <div class="detail__scores">
        <div v-for="h in SCORE_HEADS" :key="h.key" class="detail__score">
          <span class="detail__label" :title="h.tooltip">{{ h.label }}</span>
          <span class="detail__bar">
            <i :style="{ width: `${offer[h.key] * 10}%` }" />
          </span>
          <span class="detail__value">{{ offer[h.key] }}</span>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="detail__foot">
        <el-button link type="danger" @click="emit('remove')">删除</el-button>
        <div class="detail__foot-actions">
          <el-button @click="emit('update:modelValue', false)">关闭</el-button>
          <el-button type="primary" @click="emit('edit')">编辑</el-button>
        </div>
      </div>
    </template>
  </el-dialog>
</template>

<style scoped>
.detail__head {
  display: flex;
  align-items: center;
  gap: var(--mf-space-3);
}

.detail__title {
  font-size: var(--mf-font-lg);
  font-weight: var(--mf-weight-semibold);
  color: var(--mf-text-primary);
}

.detail__meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-4);
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
}

.detail__scores {
  display: flex;
  flex-direction: column;
  margin-top: var(--mf-space-5);
  border-top: 1px solid var(--mf-border-soft);
}

.detail__score {
  display: grid;
  grid-template-columns: 36px minmax(0, 1fr) 24px;
  gap: var(--mf-space-3);
  align-items: center;
  padding: 11px 0;
  border-bottom: 1px solid var(--mf-border-soft);
}

.detail__label {
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
  cursor: help;
}

.detail__bar {
  height: 6px;
  overflow: hidden;
  background: var(--mf-bg-subtle);
  border-radius: var(--mf-radius-pill);
}

.detail__bar i {
  display: block;
  height: 100%;
  background: var(--mf-primary);
  border-radius: inherit;
}

.detail__value {
  font-size: var(--mf-font-sm);
  font-variant-numeric: tabular-nums;
  text-align: right;
  color: var(--mf-text-primary);
}

.detail__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.detail__foot-actions {
  display: flex;
  gap: var(--mf-space-2);
}

.detail__foot-actions :deep(.el-button + .el-button) {
  margin-left: 0;
}
</style>
