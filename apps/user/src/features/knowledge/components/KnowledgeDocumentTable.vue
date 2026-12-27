<script setup lang="ts">
import { Delete, Download, Refresh } from '@element-plus/icons-vue'
import { ref } from 'vue'

import { formatBytes, formatDateTime, type DocumentVO, type KnowledgeBaseVO } from '@mindforge/shared'

import {
  DOCUMENT_STAGES,
  DOCUMENT_STAGE_TEXT,
  DOCUMENT_STATUS_TEXT,
  DOCUMENT_STATUS_TONE,
} from '../documentMeta'

/**
 * 知识库文档表格：文件名 / 总状态 / 三阶段进度 / 上传时间 / 行操作。
 *
 * 系统官方智库（isSystem=1）只读：不显示勾选列、重试和删除，操作列也收窄。
 * 选中结果和 clearSelection 通过事件 / expose 交给页面 composable 的批量条使用。
 */
defineProps<{
  rows: DocumentVO[]
  kb: KnowledgeBaseVO | null
  loading: boolean
  acting: string | null
}>()

const emit = defineEmits<{
  'selection-change': [selection: DocumentVO[]]
  retry: [doc: DocumentVO]
  download: [doc: DocumentVO]
  remove: [doc: DocumentVO]
}>()

const tableRef = ref()

/**
 * el-table 插槽里的 `row` 类型是 `DefaultRow`（Element Plus 的泛型占位符），
 * 直接传给需要具体类型的方法会报「缺少属性」。
 * 转一下即可 —— 和 apps/admin 里 asLog() 的做法一致。
 */
function asDoc(row: unknown): DocumentVO {
  return row as DocumentVO
}

function onSelectionChange(selection: unknown[]): void {
  emit('selection-change', selection.map(asDoc))
}

function clearSelection(): void {
  tableRef.value?.clearSelection()
}

defineExpose({ clearSelection })
</script>

<template>
  <el-table
    ref="tableRef"
    v-loading="loading"
    :data="rows"
    border
    stripe
    @selection-change="onSelectionChange"
  >
    <el-table-column v-if="kb?.isSystem !== 1" type="selection" width="48" align="center" />
    <el-table-column label="文件名" min-width="200" show-overflow-tooltip>
      <template #default="{ row }">
        <span class="doc__name">{{ asDoc(row).fileName }}</span>
        <span class="doc__size">{{ formatBytes(asDoc(row).fileSize) }}</span>
      </template>
    </el-table-column>

    <el-table-column label="状态" width="90" align="center">
      <template #default="{ row }">
        <span class="tag" :class="`tag--${DOCUMENT_STATUS_TONE[asDoc(row).status] ?? 'neutral'}`">
          {{ DOCUMENT_STATUS_TEXT[asDoc(row).status] ?? asDoc(row).status }}
        </span>
      </template>
    </el-table-column>

    <!-- 三个阶段分开显示 —— 总状态只说明「到哪一步了」，
         卡在哪一段要看这里 -->
    <el-table-column label="处理进度" width="220">
      <template #default="{ row }">
        <div class="stages">
          <span
            v-for="s in DOCUMENT_STAGES"
            :key="s.key"
            class="stage"
            :class="{
              'stage--ok': asDoc(row)[s.key] === 'SUCCESS',
              'stage--bad': asDoc(row)[s.key] === 'FAILED',
              'stage--run': ['PARSING', 'CHUNKING', 'EMBEDDING'].includes(
                asDoc(row)[s.key] ?? '',
              ),
            }"
          >
            {{ s.label
            }}{{
              DOCUMENT_STAGE_TEXT[asDoc(row)[s.key] ?? '']
                ? '·' + DOCUMENT_STAGE_TEXT[asDoc(row)[s.key] ?? '']
                : ''
            }}
          </span>
        </div>
        <p v-if="asDoc(row).errorMessage" class="doc__err" :title="asDoc(row).errorMessage ?? ''">
          {{ asDoc(row).errorMessage }}
        </p>
      </template>
    </el-table-column>

    <el-table-column label="上传时间" width="150">
      <template #default="{ row }">{{ formatDateTime(asDoc(row).createdAt) }}</template>
    </el-table-column>

    <el-table-column label="操作" :width="kb?.isSystem === 1 ? 90 : 190" fixed="right">
      <template #default="{ row }">
        <el-button
          v-if="kb?.isSystem !== 1 && asDoc(row).status === 'FAILED'"
          size="small"
          text
          type="primary"
          :icon="Refresh"
          :loading="acting === asDoc(row).documentId"
          @click="emit('retry', asDoc(row))"
        >
          重试
        </el-button>
        <el-button
          size="small"
          text
          :icon="Download"
          :loading="acting === asDoc(row).documentId"
          @click="emit('download', asDoc(row))"
          >下载</el-button
        >
        <el-button
          v-if="kb?.isSystem !== 1"
          size="small"
          text
          type="danger"
          :icon="Delete"
          @click="emit('remove', asDoc(row))"
        >
          删除
        </el-button>
      </template>
    </el-table-column>
  </el-table>
</template>

<style scoped>
.doc__name {
  font-size: var(--mf-font-sm);
}

.doc__size {
  margin-left: var(--mf-space-2);
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.doc__err {
  margin: var(--mf-space-1) 0 0;
  overflow: hidden;
  font-size: var(--mf-font-xs);
  color: var(--mf-danger-text);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.stages {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-1);
}

.stage {
  padding: 0 var(--mf-space-2);
  font-size: var(--mf-font-xs);
  line-height: 18px;
  color: var(--mf-text-tertiary);
  background-color: var(--mf-bg-subtle);
  border-radius: var(--mf-radius-pill);
}

.stage--run {
  color: var(--mf-warning-text);
  background-color: var(--mf-warning-subtle);
}

.stage--ok {
  color: var(--mf-success-text);
  background-color: var(--mf-success-subtle);
}

.stage--bad {
  color: var(--mf-danger-text);
  background-color: var(--mf-danger-subtle);
}

/* ---------- 状态标签 ---------- */
.tag {
  display: inline-block;
  padding: 0 var(--mf-space-2);
  font-size: var(--mf-font-xs);
  line-height: 20px;
  white-space: nowrap;
  border-radius: var(--mf-radius-pill);
}

.tag--neutral {
  color: var(--mf-text-secondary);
  background-color: var(--mf-bg-subtle);
}

.tag--warning {
  color: var(--mf-warning-text);
  background-color: var(--mf-warning-subtle);
}

.tag--success {
  color: var(--mf-success-text);
  background-color: var(--mf-success-subtle);
}

.tag--danger {
  color: var(--mf-danger-text);
  background-color: var(--mf-danger-subtle);
}
</style>
