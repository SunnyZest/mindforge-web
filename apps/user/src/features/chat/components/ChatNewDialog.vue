<script setup lang="ts">
import { reactive, watch } from 'vue'

import type { KnowledgeBaseVO } from '@mindforge/shared'

const props = defineProps<{
  modelValue: boolean
  saving: boolean
  kbs: KnowledgeBaseVO[]
  initialKnowledgeBaseId?: string
  initialTitle?: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', val: boolean): void
  (e: 'submit', form: { knowledgeBaseId: string; title: string }): void
}>()

const localForm = reactive({
  knowledgeBaseId: '',
  title: '',
})

watch(
  () => props.modelValue,
  (val) => {
    if (val) {
      localForm.knowledgeBaseId = props.initialKnowledgeBaseId ?? ''
      localForm.title = props.initialTitle ?? ''
    }
  },
  { immediate: true },
)

function onSubmit(): void {
  emit('submit', { ...localForm })
}
</script>

<template>
  <el-dialog
    :model-value="modelValue"
    title="新建对话"
    width="min(480px, 92vw)"
    append-to-body
    @update:model-value="emit('update:modelValue', $event)"
  >
    <el-form label-position="top" @submit.prevent="onSubmit">
      <el-form-item label="知识库（可选）">
        <el-select
          v-model="localForm.knowledgeBaseId"
          placeholder="选择知识库，不选为通用顾问"
          clearable
        >
          <el-option label="MindForge AI 通用顾问（无需知识库）" value="" />
          <el-option
            v-for="k in kbs"
            :key="k.id"
            :label="k.isSystem === 1 ? `${k.name}（官方智库）` : k.name"
            :value="k.id"
          >
            <div class="opt-row">
              <span class="opt-row__left">
                <span>{{ k.name }}</span>
                <el-tag v-if="k.isSystem === 1" type="success" size="small" effect="plain" round>
                  官方智库
                </el-tag>
              </span>
              <span class="opt__hint">{{ k.documentCount ?? 0 }} 份文档</span>
            </div>
          </el-option>
        </el-select>
        <p v-if="localForm.knowledgeBaseId" class="opt-tip">
          双路检索已开启：提问时将同时检索当前所选知识库与全站官方智库，并经 Rerank 联合精排。
        </p>
      </el-form-item>

      <el-form-item label="标题">
        <el-input v-model="localForm.title" placeholder="如：系统架构与求职咨询" maxlength="255" />
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="emit('update:modelValue', false)">取消</el-button>
      <el-button type="primary" :loading="saving" @click="onSubmit">
        创建
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.opt-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}

.opt-row__left {
  display: flex;
  align-items: center;
  gap: 6px;
}

.opt__hint {
  margin-left: var(--mf-space-2);
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.opt-tip {
  margin: 6px 0 0;
  font-size: 12px;
  color: var(--mf-text-tertiary);
  line-height: 1.5;
}
</style>
