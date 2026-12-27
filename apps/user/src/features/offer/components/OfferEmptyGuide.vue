<script setup lang="ts">
import { Plus, Trophy } from '@element-plus/icons-vue'

import EmptyGuidePanel from '@/components/empty/EmptyGuidePanel.vue'

/**
 * Offer 空态引导：静态示例（不写库、不可交互）+ 添加第一个 Offer 的入口。
 * 从 OffersView 的模板里拆出，示例数据只在这里用得到。
 */
const emit = defineEmits<{
  create: []
}>()

const DEMO_OFFERS = [
  {
    company: 'A 公司',
    salary: '28 万 / 年',
    scores: [
      { label: '薪资', value: 8 },
      { label: '技术', value: 9 },
      { label: '平台', value: 8 },
      { label: '作息', value: 6 },
      { label: '通勤', value: 7 },
    ],
  },
  {
    company: 'B 公司',
    salary: '32 万 / 年',
    scores: [
      { label: '薪资', value: 9 },
      { label: '技术', value: 7 },
      { label: '平台', value: 9 },
      { label: '作息', value: 5 },
      { label: '通勤', value: 8 },
    ],
  },
]
</script>

<template>
  <EmptyGuidePanel title="还没有 Offer" tone="copper">
    <template #icon><Trophy /></template>
    <div class="demo-offers">
      <div v-for="d in DEMO_OFFERS" :key="d.company" class="demo-offer">
        <span class="demo-offer__tag">示例</span>
        <span class="demo-offer__company">{{ d.company }}</span>
        <span class="demo-offer__salary">{{ d.salary }}</span>
        <div class="demo-offer__scores">
          <div v-for="s in d.scores" :key="s.label" class="demo-offer__score">
            <span class="demo-offer__score-label">{{ s.label }}</span>
            <span class="demo-offer__bar">
              <i :style="{ width: `${s.value * 10}%` }" />
            </span>
            <span class="demo-offer__score-value">{{ s.value }}</span>
          </div>
        </div>
      </div>
    </div>
    <template #actions>
      <el-button type="primary" :icon="Plus" @click="emit('create')">添加第一个 Offer</el-button>
    </template>
  </EmptyGuidePanel>
</template>

<style scoped>
.demo-offers {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 var(--mf-space-6);
}

.demo-offer {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px 0;
  border-top: 1px solid var(--mf-border-soft);
}

.demo-offer__tag {
  align-self: flex-start;
  font-size: 11px;
  color: var(--mf-text-tertiary);
}

.demo-offer__company {
  font-size: var(--mf-font-sm);
  font-weight: var(--mf-weight-semibold);
  color: var(--mf-text-primary);
}

.demo-offer__salary {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
}

.demo-offer__scores {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 4px;
}

.demo-offer__score {
  display: grid;
  grid-template-columns: 32px 1fr 16px;
  gap: 6px;
  align-items: center;
  font-size: 11px;
  color: var(--mf-text-tertiary);
}

.demo-offer__bar {
  height: 4px;
  overflow: hidden;
  background: var(--mf-bg-subtle);
  border-radius: var(--mf-radius-pill);
}

.demo-offer__bar i {
  display: block;
  height: 100%;
  background: var(--mf-primary);
  border-radius: inherit;
}

.demo-offer__score-value {
  text-align: right;
}

@media (max-width: 720px) {
  .demo-offers {
    grid-template-columns: 1fr;
  }
}
</style>
