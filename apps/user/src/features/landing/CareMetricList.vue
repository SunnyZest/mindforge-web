<script setup lang="ts">
import { computed } from 'vue'

import type { WeatherCareVO } from '@mindforge/shared'

import CareMetricIcon from './CareMetricIcon.vue'

/**
 * 天气关怀卡片右侧指标条：空气质量 / 体感 / 紫外线 / 风力。
 * 只列有数据的项，避免出现「null」或空白值；一项都没有时整块不渲染。
 */
const props = defineProps<{
  weather: WeatherCareVO
}>()

interface CareMetric {
  key: 'air' | 'feels' | 'uv' | 'wind'
  label: string
  value: string
}

const metrics = computed<CareMetric[]>(() => {
  const w = props.weather
  const items: CareMetric[] = []
  if (w.aqiLevel) {
    items.push({ key: 'air', label: '空气质量', value: w.aqiLevel })
  }
  if (w.apparentMin !== null && w.apparentMax !== null) {
    items.push({ key: 'feels', label: '体感', value: `${w.apparentMin}~${w.apparentMax}°C` })
  }
  if (w.uvLevel) {
    items.push({ key: 'uv', label: '紫外线', value: w.uvLevel })
  }
  if (w.windDirection && w.windLevel !== null) {
    items.push({ key: 'wind', label: w.windDirection, value: `${w.windLevel} 级` })
  }
  return items
})
</script>

<template>
  <ul v-if="metrics.length" class="care__metrics">
    <li v-for="m in metrics" :key="m.key" class="care__metric">
      <CareMetricIcon :kind="m.key" />
      <span class="care__metric-label">{{ m.label }}</span>
      <span class="care__metric-value">{{ m.value }}</span>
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
