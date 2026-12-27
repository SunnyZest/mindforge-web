<script setup lang="ts">
/**
 * 批量管理工具条：已选计数 + 全选本页 / 清空已选 / 批量删除。
 *
 * 位置、文案和按钮顺序在原职位页与面试页是逐字一致的，抽出来避免两边
 * 各自改样式后对不齐；选中态数据与删除请求由 `useBatchSelection` 管理。
 */
defineProps<{
  selectedCount: number
  totalCount: number
  unit: string
  deleting?: boolean
}>()

const emit = defineEmits<{
  'select-all': []
  clear: []
  remove: []
}>()
</script>

<template>
  <div class="batch-bar">
    <span class="batch-bar__tip">
      已选择 <strong>{{ selectedCount }}</strong> / {{ totalCount }} {{ unit }}
    </span>
    <div class="batch-bar__actions">
      <el-button size="small" @click="emit('select-all')">全选本页</el-button>
      <el-button size="small" @click="emit('clear')">清空已选</el-button>
      <el-button
        type="danger"
        size="small"
        :disabled="selectedCount === 0"
        :loading="deleting"
        @click="emit('remove')"
      >
        批量删除
      </el-button>
    </div>
  </div>
</template>

<style scoped>
.batch-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--mf-space-3) 0;
  border-top: 1px solid var(--mf-border-soft);
  border-bottom: 1px solid var(--mf-border-soft);
}

.batch-bar__tip {
  font-size: var(--mf-font-size-sm);
  color: var(--mf-text-primary);
}

.batch-bar__tip strong {
  color: var(--mf-primary);
}

.batch-bar__actions {
  display: inline-flex;
  align-items: center;
  gap: var(--mf-space-2);
}
</style>
