<script setup lang="ts">
import { Check, CopyDocument } from '@element-plus/icons-vue'
import type { ResumeOptimizeItem } from '@mindforge/shared'
import { TARGET_LABEL } from '../composables/useResumeOptimizeSession'

defineProps<{
  rewrites: ResumeOptimizeItem[]
  appliedSet: Set<number>
}>()

const emit = defineEmits<{
  apply: [item: ResumeOptimizeItem, index: number]
  copy: [text: string | null]
}>()
</script>

<template>
  <div v-if="rewrites.length" class="block">
    <h3 class="block__label block__label--ok">
      改写建议
      <span class="block__count">{{ rewrites.length }}</span>
    </h3>
    <p class="block__note">事实没变，只是换个说法。可点击「一键采纳到简历」自动替换原句。</p>

    <article v-for="(it, i) in rewrites" :key="i" class="item">
      <span class="item__where">{{ TARGET_LABEL[it.target ?? ''] ?? '整体' }}</span>

      <div v-if="it.original" class="item__field">
        <span class="item__key">原句</span>
        <p class="item__val item__val--old">{{ it.original }}</p>
      </div>

      <div v-if="it.issue" class="item__field">
        <span class="item__key">问题</span>
        <p class="item__val">{{ it.issue }}</p>
      </div>

      <div v-if="it.rewritten" class="item__field">
        <span class="item__key">改成</span>
        <p class="item__val item__val--new">{{ it.rewritten }}</p>
        <div class="item__btns">
          <el-button
            size="small"
            :type="appliedSet.has(i) ? 'success' : 'primary'"
            :plain="appliedSet.has(i)"
            :icon="Check"
            @click="emit('apply', it, i)"
          >
            {{ appliedSet.has(i) ? '已采纳' : '一键采纳到简历' }}
          </el-button>
          <el-button
            size="small"
            text
            type="primary"
            :icon="CopyDocument"
            @click="emit('copy', it.rewritten)"
          >
            复制
          </el-button>
        </div>
      </div>

      <p v-if="it.suggestion" class="item__tip">{{ it.suggestion }}</p>
    </article>
  </div>
</template>

<style scoped>
.block {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-3);
}

.block__label {
  display: flex;
  gap: var(--mf-space-2);
  align-items: center;
  margin: 0;
  font-size: var(--mf-font-md);
  font-weight: var(--mf-weight-medium);
}

.block__label--ok {
  color: var(--mf-success);
}

.block__count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 var(--mf-space-1);
  font-size: var(--mf-font-xs);
  color: #fff;
  background-color: var(--mf-success);
  border-radius: var(--mf-radius-pill);
}

.block__note {
  margin: 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.item {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-2);
  padding: var(--mf-space-4);
  background-color: var(--mf-bg-subtle);
  border-left: 3px solid var(--mf-success);
  border-radius: var(--mf-radius-md);
}

.item__where {
  align-self: flex-start;
  padding: 2px var(--mf-space-2);
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
  background-color: var(--mf-bg-surface);
  border-radius: var(--mf-radius-sm);
}

.item__field {
  display: grid;
  grid-template-columns: 48px 1fr;
  gap: var(--mf-space-2);
  align-items: baseline;
}

.item__key {
  font-size: var(--mf-font-xs);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-tertiary);
}

.item__val {
  margin: 0;
  font-size: var(--mf-font-sm);
  line-height: 1.6;
}

.item__val--old {
  color: var(--mf-text-secondary);
  text-decoration: line-through;
}

.item__val--new {
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-primary);
}

.item__btns {
  grid-column: 2;
  display: flex;
  gap: var(--mf-space-2);
  margin-top: var(--mf-space-2);
}

.item__tip {
  margin: var(--mf-space-1) 0 0;
  font-size: var(--mf-font-xs);
  line-height: 1.6;
  color: var(--mf-text-tertiary);
}
</style>
