<script setup lang="ts">
import { Back, ChatDotRound, Edit, Upload } from '@element-plus/icons-vue'

import KnowledgeBaseDialog from '@/features/knowledge/components/KnowledgeBaseDialog.vue'
import KnowledgeDocumentTable from '@/features/knowledge/components/KnowledgeDocumentTable.vue'
import { useKnowledgeDetail } from '@/features/knowledge/composables/useKnowledgeDetail'
import { DOCUMENT_ACCEPT } from '@/features/knowledge/documentMeta'

/**
 * 知识库详情页：只保留页头 / 统计 / 文档面板的排版。
 * 数据加载、自动轮询、上传、批量与行操作在 features/knowledge/composables/useKnowledgeDetail。
 */
const {
  loading,
  uploading,
  acting,
  kb,
  stats,
  rows,
  total,
  query,
  dialogVisible,
  fileInput,
  refreshing,
  exhausted,
  selectedRows,
  tableRef,
  batchActing,
  empty,
  load,
  pickFile,
  onFileChange,
  clearSelection,
  onSelectionChange,
  onBatchRetry,
  onBatchDelete,
  onRetry,
  onDownload,
  onRemove,
  resume,
  startChat,
  goBack,
} = useKnowledgeDetail()
</script>

<template>
  <div class="page">
    <header class="head">
      <el-button text :icon="Back" @click="goBack">返回列表</el-button>

      <div class="head__main">
        <div class="head__title-row">
          <h1 class="head__title">{{ kb?.name ?? '知识库' }}</h1>
          <el-tag v-if="kb?.isSystem === 1" type="success" size="small" effect="plain" round>
            官方智库
          </el-tag>
        </div>
        <p class="head__meta">{{ kb?.description || '（没有描述）' }}</p>
      </div>

      <div class="head__actions">
        <el-button
          v-if="kb?.isSystem !== 1"
          :icon="Edit"
          :disabled="!kb"
          @click="dialogVisible = true"
          >编辑</el-button
        >
        <el-button type="primary" :icon="ChatDotRound" :disabled="!kb" @click="startChat">
          开始问答
        </el-button>
      </div>
    </header>

    <!-- ---------- 统计 ---------- -->
    <div class="stats">
      <div class="stat">
        <span class="stat__n">{{ stats?.documentCount ?? '-' }}</span>
        <span class="stat__t">文档</span>
      </div>
      <div class="stat">
        <span class="stat__n">{{ stats?.chunkCount ?? '-' }}</span>
        <span class="stat__t">分段</span>
      </div>
      <div class="stat">
        <span class="stat__n stat__n--ok">{{ stats?.completedDocuments ?? '-' }}</span>
        <span class="stat__t">已完成</span>
      </div>
      <div class="stat">
        <!-- 失败数为 0 时压淡 —— 没失败就别用红色抢注意力 -->
        <span class="stat__n" :class="{ 'stat__n--bad': (stats?.failedDocuments ?? 0) > 0 }">
          {{ stats?.failedDocuments ?? '-' }}
        </span>
        <span class="stat__t">失败</span>
      </div>
    </div>

    <!-- ---------- 文档 ---------- -->
    <section class="pane">
      <div class="pane__head">
        <h2 class="pane__title">文档</h2>

        <div class="pane__actions">
          <span v-if="refreshing || exhausted" class="refresh">
            <span class="refresh__dot" :class="{ 'refresh__dot--on': refreshing }" />
            {{ exhausted ? '自动刷新已暂停' : '处理中，自动刷新' }}
            <el-button v-if="exhausted" link type="primary" @click="resume">继续</el-button>
          </span>

          <template v-if="kb?.isSystem !== 1">
            <input
              ref="fileInput"
              type="file"
              multiple
              :accept="DOCUMENT_ACCEPT"
              class="pane__file"
              @change="onFileChange"
            />
            <el-button type="primary" :icon="Upload" :loading="uploading" @click="pickFile">
              上传文档
            </el-button>
          </template>
          <el-tag v-else type="info" effect="plain">官方智库仅供浏览，不能上传</el-tag>
        </div>
      </div>

      <div v-if="kb?.isSystem !== 1 && selectedRows.length > 0" class="batch-bar">
        <span class="batch-bar__tip">
          已选择 <strong>{{ selectedRows.length }}</strong> 篇文档
        </span>
        <div class="batch-bar__actions">
          <el-button
            type="warning"
            size="small"
            :loading="batchActing"
            @click="onBatchRetry"
          >
            批量重试
          </el-button>
          <el-button
            type="danger"
            size="small"
            :loading="batchActing"
            @click="onBatchDelete"
          >
            批量删除
          </el-button>
          <el-button link size="small" @click="clearSelection">取消选择</el-button>
        </div>
      </div>

      <KnowledgeDocumentTable
        ref="tableRef"
        :rows="rows"
        :kb="kb"
        :loading="loading"
        :acting="acting"
        @selection-change="onSelectionChange"
        @retry="onRetry"
        @download="onDownload"
        @remove="onRemove"
      />

      <el-empty
        v-if="empty"
        :image-size="80"
        :description="kb?.isSystem === 1 ? '该官方智库暂无文档' : '还没有文档'"
      >
        <el-button
          v-if="kb?.isSystem !== 1"
          type="primary"
          :icon="Upload"
          :loading="uploading"
          @click="pickFile"
        >
          上传文档
        </el-button>
      </el-empty>

      <el-pagination
        v-if="total > query.pageSize"
        v-model:current-page="query.page"
        v-model:page-size="query.pageSize"
        :total="total"
        :page-sizes="[10, 20, 50]"
        layout="total, sizes, prev, pager, next"
        class="pane__pager"
        @change="() => load()"
      />
    </section>

    <KnowledgeBaseDialog v-model="dialogVisible" :kb="kb" @saved="load" />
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

/* ---------- 头部 ---------- */
.head {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-4);
  align-items: center;
}

.head__main {
  flex: 1;
  min-width: 0;
}

.head__title-row {
  display: flex;
  align-items: center;
  gap: var(--mf-space-2);
  margin-bottom: var(--mf-space-1);
}

.head__title {
  margin: 0;
  font-size: var(--mf-font-xl);
  font-weight: var(--mf-weight-semibold);
  letter-spacing: -0.02em;
}

.head__meta {
  margin: 0;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
  line-height: 1.6;
}

.head__actions {
  display: flex;
  gap: var(--mf-space-2);
  align-items: center;
}

/* ---------- 统计 ---------- */
.stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--mf-space-4);
}

@media (width <= 640px) {
  .stats {
    grid-template-columns: repeat(2, 1fr);
  }
}

.stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--mf-space-4) 0;
}

.stat__n {
  font-size: var(--mf-font-xl);
  font-weight: var(--mf-weight-medium);
  line-height: 1.2;
  letter-spacing: -0.02em;
}

.stat__n--ok {
  color: var(--mf-success-text);
}

.stat__n--bad {
  color: var(--mf-danger-text);
}

.stat__t {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

/* ---------- 面板 ---------- */
.pane {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-4);
  padding: var(--mf-space-4) 0;
  border-top: 1px solid var(--mf-border-soft);
  transition: all var(--mf-duration-fast) var(--mf-ease-out);
}

.pane__head {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-4);
  align-items: center;
  justify-content: space-between;
}

.pane__title {
  margin: 0;
  font-size: var(--mf-font-md);
  font-weight: var(--mf-weight-medium);
}

.pane__actions {
  display: flex;
  gap: var(--mf-space-3);
  align-items: center;
}

/* 原生文件选择器藏起来，点击由「上传文档」按钮转发 */
.pane__file {
  display: none;
}

.pane__pager {
  justify-content: flex-end;
}

/* ---------- 自动刷新指示 ---------- */
.refresh {
  display: inline-flex;
  gap: var(--mf-space-2);
  align-items: center;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-tertiary);
}

.refresh__dot {
  width: 6px;
  height: 6px;
  background-color: var(--mf-text-tertiary);
  border-radius: 50%;
}

.refresh__dot--on {
  background-color: var(--mf-primary);
  animation: pulse 1.6s ease-in-out infinite;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.35;
  }
}

@media (prefers-reduced-motion: reduce) {
  .refresh__dot--on {
    animation: none;
  }
}

.batch-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--mf-space-2) var(--mf-space-4);
  margin-bottom: var(--mf-space-3);
  background: var(--el-color-primary-light-9);
  border: 1px solid var(--el-color-primary-light-7);
  border-radius: var(--mf-radius-md);
}

.batch-bar__tip {
  font-size: var(--mf-font-size-sm);
  color: var(--el-text-color-primary);
}

.batch-bar__tip strong {
  color: var(--el-color-primary);
}

.batch-bar__actions {
  display: inline-flex;
  align-items: center;
  gap: var(--mf-space-2);
}
</style>
