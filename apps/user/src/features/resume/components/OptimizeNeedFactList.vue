<script setup lang="ts">
import { Warning } from '@element-plus/icons-vue'
import type { ResumeOptimizeItem } from '@mindforge/shared'
import { TARGET_LABEL } from '../composables/useResumeOptimizeSession'

defineProps<{
  needFacts: ResumeOptimizeItem[]
}>()
</script>

<template>
  <div v-if="needFacts.length" class="block">
    <h3 class="block__label block__label--warn">
      <el-icon><Warning /></el-icon>
      待补事实
      <span class="block__count">{{ needFacts.length }}</span>
    </h3>
    <p class="block__note">
      这些地方 AI <strong>不会替你写</strong> —— 缺的是真实数据，编出来在面试里一追问就露馅。
      请你把实际情况补上，再自己润色。
    </p>

    <article v-for="(it, i) in needFacts" :key="i" class="item item--warn">
      <span class="item__where">{{ TARGET_LABEL[it.target ?? ''] ?? '整体' }}</span>

      <div v-if="it.original" class="item__field">
        <span class="item__key">原句</span>
        <p class="item__val item__val--old">{{ it.original }}</p>
      </div>

      <div v-if="it.issue" class="item__field">
        <span class="item__key">问题</span>
        <p class="item__val">{{ it.issue }}</p>
      </div>

      <div v-if="it.missingFact" class="item__field">
        <span class="item__key">缺什么</span>
        <p class="item__val item__val--missing">{{ it.missingFact }}</p>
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

.block__label--warn {
  color: var(--mf-warning);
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
  background-color: var(--mf-warning);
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
  border-left: 3px solid var(--mf-warning);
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

.item__val--missing {
  font-weight: var(--mf-weight-medium);
  color: var(--mf-warning);
}

.item__tip {
  margin: var(--mf-space-1) 0 0;
  font-size: var(--mf-font-xs);
  line-height: 1.6;
  color: var(--mf-text-tertiary);
}
</style>
