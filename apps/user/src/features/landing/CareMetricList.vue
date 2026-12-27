<script setup lang="ts">
import { computed } from 'vue'

import type { WeatherCareVO } from '@mindforge/shared'

import CareMetricIcon from './CareMetricIcon.vue'
import { resolveCareMetrics } from './careMetrics'

/**
 * 天气关怀卡片右侧指标条：展示后端按情境挑好的 2~4 项（雨雪天优先带伞提醒、
 * 污染天优先空气质量等），并支持旧版后端退回固定四项。
 * 只列有数据的项，避免出现「null」或空白值；一项都没有时整块不渲染。
 */
const props = defineProps<{
  weather: WeatherCareVO
}>()

const metrics = computed(() => resolveCareMetrics(props.weather))
</script>

<template>
  <ul v-if="metrics.length" class="care__metrics">
    <li
      v-for="item in metrics"
      :key="item.key"
      class="care__metric"
      :class="{ 'care__metric--warn': item.tone === 'warn' }"
    >
      <CareMetricIcon :kind="item.key" />
      <span class="care__metric-label">{{ item.label }}</span>
      <span class="care__metric-value">{{ item.value }}</span>
    </li>
  </ul>
</template>

<style scoped>
.care__metrics {
  display: flex;
  flex-direction: column;
  grid-row: 1 / span 2;
  grid-column: 2;
  gap: 7px;
  min-width: 0;
  margin: 0;
  padding: 0;
  list-style: none;
}

.care__metric {
  display: flex;
  gap: 8px;
  align-items: center;
  min-width: 0;
  min-height: 34px;
  padding: 0 11px 0 7px;
  background: color-mix(in srgb, var(--mf-bg-surface) 58%, transparent);
  border: 1px solid color-mix(in srgb, var(--mf-text-primary) 8%, transparent);
  border-radius: 999px;
  transition:
    background-color 0.2s ease,
    border-color 0.2s ease;
}

.care__metric--warn {
  background: color-mix(in srgb, var(--mf-warning-subtle) 58%, transparent);
  border-color: color-mix(in srgb, var(--mf-warning) 24%, transparent);
}

.care__metric-label {
  overflow: hidden;
  font-size: 12.5px;
  color: var(--mf-text-secondary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.care__metric-value {
  flex: none;
  margin-left: auto;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--mf-text-primary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.care__metric--warn .care__metric-value {
  color: var(--mf-warning-text);
}

@media (max-width: 560px) {
  .care__metrics {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-row: auto;
    grid-column: 1;
    gap: 6px;
  }

  .care__metric {
    gap: 6px;
    padding: 0 8px 0 5px;
  }

  .care__metric-label,
  .care__metric-value {
    font-size: 11.5px;
  }
}

@media (max-width: 350px) {
  .care__metrics {
    grid-template-columns: 1fr;
  }
}
</style>
