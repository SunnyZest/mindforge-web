<script setup lang="ts">
import { Check } from '@element-plus/icons-vue'
import type { ResumeJobAnalysisItemVO } from '@mindforge/shared'
import {
  CATEGORY_LABELS,
  VERDICT_META,
} from '../composables/useJobMatchScore'

defineProps<{
  items: ResumeJobAnalysisItemVO[]
  countByVerdict: Record<string, number>
  activeTab: string
}>()

const emit = defineEmits<{
  'update:activeTab': [tab: string]
}>()
</script>

<template>
  <section class="verdicts-section">
    <div class="tabs-header">
      <div class="tabs-group">
        <button
          type="button"
          class="tab-btn"
          :class="{ 'tab-btn--active': activeTab === 'ALL' }"
          @click="emit('update:activeTab', 'ALL')"
        >
          全部要求 ({{ countByVerdict['ALL'] || 0 }})
        </button>
        <button
          v-for="(meta, v) in VERDICT_META"
          :key="v"
          type="button"
          class="tab-btn"
          :class="{
            'tab-btn--active': activeTab === v,
            [`tab-btn--${meta.tagType}`]: true,
          }"
          @click="emit('update:activeTab', v)"
        >
          {{ meta.label }} ({{ countByVerdict[v] || 0 }})
        </button>
      </div>
      <p class="tabs-note">
        优先处理<strong>真实缺口</strong>与<strong>表达缺口</strong>，可显著提升简历通过率。
      </p>
    </div>

    <div v-if="items.length" class="items-list">
      <div
        v-for="(item, idx) in items"
        :key="idx"
        class="verdict-item"
        :class="`verdict-item--${item.verdict.toLowerCase()}`"
      >
        <div class="item-head">
          <div class="item-tags">
            <el-tag :type="VERDICT_META[item.verdict].tagType" effect="dark" size="small">
              {{ VERDICT_META[item.verdict].label }}
            </el-tag>
            <el-tag size="small" type="info">
              {{ CATEGORY_LABELS[item.category] }}
            </el-tag>
          </div>
          <h5 class="item-req">{{ item.requirement }}</h5>
        </div>

        <!-- 简历原文证据（若有） -->
        <div v-if="item.evidence" class="item-evidence">
          <span class="evidence-tag">简历原文依据:</span>
          <blockquote class="evidence-quote">“{{ item.evidence }}”</blockquote>
        </div>

        <!-- 行动指导建议 -->
        <div class="item-advice">
          <el-icon><Check /></el-icon>
          <div class="advice-content">
            <strong>行动建议：</strong>
            <span>{{ item.advice }}</span>
          </div>
        </div>
      </div>
    </div>

    <el-empty v-else description="该分类下没有相关条目" :image-size="60" />
  </section>
</template>

<style scoped>
.verdicts-section {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-3);
}

.tabs-header {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-2);
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--mf-space-1);
}

.tabs-group {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-1);
}

.tab-btn {
  padding: var(--mf-space-1) var(--mf-space-3);
  font-size: var(--mf-font-xs);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-pill);
  background: var(--mf-bg-subtle);
  color: var(--mf-text-secondary);
  cursor: pointer;
  transition: all var(--mf-duration-fast) var(--mf-ease-out);
}

.tab-btn:hover {
  background-color: var(--mf-bg-surface);
  color: var(--mf-text-primary);
}

.tab-btn--active {
  background-color: var(--mf-primary);
  border-color: var(--mf-primary);
  color: #fff;
}

.tabs-note {
  margin: 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.items-list {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-3);
}

.verdict-item {
  padding: var(--mf-space-4);
  background-color: var(--mf-glass-card);
  border: 1px solid var(--mf-glass-border-soft);
  border-left-width: 4px;
  border-radius: var(--mf-radius-md);
  transition: transform var(--mf-duration-fast) var(--mf-ease-out);
}

.verdict-item--real_gap {
  border-left-color: var(--mf-danger);
}

.verdict-item--expression_gap {
  border-left-color: var(--mf-warning);
}

.verdict-item--insufficient_evidence {
  border-left-color: var(--mf-warning);
}

.verdict-item--uncertain {
  border-left-color: var(--mf-text-tertiary);
}

.verdict-item--matched {
  border-left-color: var(--mf-success);
}

.item-head {
  display: flex;
  gap: var(--mf-space-2);
  align-items: baseline;
  margin-bottom: var(--mf-space-2);
}

.item-tags {
  display: flex;
  gap: var(--mf-space-1);
}

.item-req {
  margin: 0;
  font-size: var(--mf-font-sm);
  font-weight: var(--mf-weight-medium);
}

.item-evidence {
  margin-bottom: var(--mf-space-2);
  padding: var(--mf-space-2) var(--mf-space-3);
  font-size: var(--mf-font-xs);
  background-color: var(--mf-bg-subtle);
  border-radius: var(--mf-radius-sm);
}

.evidence-tag {
  color: var(--mf-text-tertiary);
  margin-right: var(--mf-space-1);
}

.evidence-quote {
  display: inline;
  margin: 0;
  font-style: italic;
  color: var(--mf-text-secondary);
}

.item-advice {
  display: flex;
  gap: var(--mf-space-2);
  align-items: flex-start;
  padding: var(--mf-space-2);
  font-size: var(--mf-font-xs);
  background-color: var(--mf-primary-subtle);
  border-radius: var(--mf-radius-sm);
  color: var(--mf-primary-text);
}

.advice-content {
  line-height: 1.5;
}
</style>
