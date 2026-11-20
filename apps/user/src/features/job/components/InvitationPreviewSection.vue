<script setup lang="ts">
import {
  JOB_EVENT_MODE_LABELS,
  JOB_EVENT_TYPE_LABELS,
  type JobEventMode,
  type JobEventType,
  type JobVO,
} from '@mindforge/shared'
import type { PreviewRow } from '../composables/useInvitationExtract'

defineProps<{
  rows: PreviewRow[]
  jobs: JobVO[]
  warning: string | null
  footText: string
}>()

const TYPE_OPTIONS = (Object.keys(JOB_EVENT_TYPE_LABELS) as JobEventType[]).map((v) => ({
  value: v,
  label: JOB_EVENT_TYPE_LABELS[v],
}))

const MODE_OPTIONS = (Object.keys(JOB_EVENT_MODE_LABELS) as JobEventMode[]).map((v) => ({
  value: v,
  label: JOB_EVENT_MODE_LABELS[v],
}))
</script>

<template>
  <div class="preview">
    <el-alert
      v-if="warning"
      :title="warning"
      type="warning"
      :closable="false"
      show-icon
      class="preview__alert"
    />

    <el-table :data="rows" size="small" class="preview__table" max-height="420">
      <el-table-column width="46">
        <template #default="{ row }">
          <el-checkbox v-model="row.checked" />
        </template>
      </el-table-column>

      <el-table-column label="日程" min-width="200">
        <template #default="{ row }">
          <el-input v-model="row.title" size="small" placeholder="标题" />
          <div v-if="row.note" class="preview__note">{{ row.note }}</div>
        </template>
      </el-table-column>

      <el-table-column label="时间" width="196">
        <template #default="{ row }">
          <el-date-picker
            v-model="row.eventAt"
            type="datetime"
            size="small"
            value-format="YYYY-MM-DDTHH:mm:ss"
            placeholder="原文没写，请补"
            style="width: 100%"
          />
          <el-tag v-if="row.eventAtDerived" size="small" type="warning" class="preview__tag">
            由口语换算
          </el-tag>
        </template>
      </el-table-column>

      <el-table-column label="类型" width="120">
        <template #default="{ row }">
          <el-select v-model="row.eventType" size="small" placeholder="未识别" clearable>
            <el-option
              v-for="o in TYPE_OPTIONS"
              :key="o.value"
              :value="o.value"
              :label="o.label"
            />
          </el-select>
          <el-tag v-if="row.eventTypeMissing" size="small" class="preview__tag">原文未写</el-tag>
        </template>
      </el-table-column>

      <el-table-column label="形式" width="104">
        <template #default="{ row }">
          <el-select v-model="row.eventMode" size="small" placeholder="未写" clearable>
            <el-option
              v-for="o in MODE_OPTIONS"
              :key="o.value"
              :value="o.value"
              :label="o.label"
            />
          </el-select>
        </template>
      </el-table-column>

      <el-table-column label="关联职位" width="190">
        <template #default="{ row }">
          <el-select
            v-model="row.jobId"
            size="small"
            filterable
            placeholder="请选择职位"
            :class="{ 'preview__job--missing': !row.jobId }"
          >
            <el-option
              v-for="j in jobs"
              :key="j.id"
              :value="j.id"
              :label="j.companyName ? `${j.companyName} · ${j.title}` : j.title"
            />
          </el-select>
          <el-tag v-if="!row.jobId" size="small" type="danger" class="preview__tag">
            必须关联职位
          </el-tag>
        </template>
      </el-table-column>

      <el-table-column label="状态" width="92">
        <template #default="{ row }">
          <el-tag v-if="row.duplicated" size="small" type="info">已存在</el-tag>
          <span v-else class="preview__ok">待导入</span>
        </template>
      </el-table-column>
    </el-table>

    <p class="preview__foot">{{ footText }}</p>
  </div>
</template>

<style scoped>
.preview {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-3);
}

.preview__alert {
  margin-bottom: var(--mf-space-2);
}

.preview__table {
  border-radius: var(--mf-radius-md);
  overflow: hidden;
}

.preview__note {
  margin-top: 4px;
  font-size: 11px;
  color: var(--mf-text-tertiary);
  white-space: pre-wrap;
  line-height: 1.4;
}

.preview__tag {
  margin-top: 4px;
  display: inline-block;
}

.preview__job--missing :deep(.el-input__wrapper) {
  box-shadow: 0 0 0 1px var(--mf-danger) inset;
}

.preview__ok {
  font-size: var(--mf-font-xs);
  color: var(--mf-success);
}

.preview__foot {
  margin: var(--mf-space-2) 0 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
}
</style>
