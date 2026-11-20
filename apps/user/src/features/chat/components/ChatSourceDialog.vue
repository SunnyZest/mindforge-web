<script setup lang="ts">
import type { ChunkVO } from '@mindforge/shared'

defineProps<{
  modelValue: boolean
  loading: boolean
  chunk: ChunkVO | null
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', val: boolean): void
}>()
</script>

<template>
  <el-dialog
    :model-value="modelValue"
    title="原文片段"
    width="min(640px, 92vw)"
    append-to-body
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div v-loading="loading" class="chunk">
      <template v-if="chunk">
        <p class="chunk__meta">
          {{ chunk.documentName ?? '文档' }}
          <template v-if="chunk.chunkIndex !== null">
            · 第 {{ chunk.chunkIndex + 1 }} 块
          </template>
          <template v-if="chunk.pageNo"> · 第 {{ chunk.pageNo }} 页</template>
        </p>
        <pre class="chunk__text">{{ chunk.content }}</pre>
      </template>
    </div>
  </el-dialog>
</template>

<style scoped>
.chunk__meta {
  margin: 0 0 var(--mf-space-3);
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.chunk__text {
  max-height: 420px;
  margin: 0;
  overflow-y: auto;
  font-family: inherit;
  font-size: var(--mf-font-sm);
  line-height: 1.8;
  color: var(--mf-text-secondary);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
