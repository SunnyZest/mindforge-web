<script setup lang="ts">
import { computed } from 'vue'

import type { WeatherCareVO } from '@mindforge/shared'

import CareMetricList from './CareMetricList.vue'
import CareWeatherGlyph from './CareWeatherGlyph.vue'

/**
 * 首页「天气关怀」卡片：
 *   - 有真实天气数据时：明日地点 / 温度 / 天气 + 指标条 + 关怀语；
 *   - 没有数据（接口未就绪 / 上游失败 / 内网访问）时：只保留「今天辛苦了」这行话，
 *     不猜城市、不编数字 —— 关心是真的，数据宁缺毋滥。
 *
 * 文案里的「今天辛苦了 / 路虽长远，行则将至」是固定关怀语，不随天气变化。
 */
const props = defineProps<{
  weather: WeatherCareVO | null
}>()

const showWeather = computed(
  () => props.weather?.available === true && props.weather.city !== null,
)

const tempText = computed(() => {
  const w = props.weather
  if (!w || w.tempMin === null || w.tempMax === null) return ''
  return `${w.tempMin}~${w.tempMax}`
})

const placeText = computed(() => {
  const w = props.weather
  if (!w?.city) return ''
  return `${w.dayLabel || '明天'} · ${w.city}`
})
</script>

<template>
  <aside
    class="care"
    :class="showWeather ? 'care--full' : 'care--quote'"
    aria-label="每日关怀"
  >
    <template v-if="showWeather && weather">
      <div class="care__weather">
        <p class="care__where">
          <svg class="care__pin" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path
              d="M8 1.2a4.8 4.8 0 0 0-4.8 4.8c0 3.4 4.8 7.8 4.8 7.8s4.8-4.4 4.8-7.8A4.8 4.8 0 0 0 8 1.2zm0 6.6a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6z"
            />
          </svg>
          {{ placeText }}
        </p>

        <div class="care__temp-row">
          <span class="care__temp">
            {{ tempText }}<small class="care__unit">°C</small>
          </span>
          <span class="care__cond">{{ weather.weatherText }}</span>
          <span class="care__glyph">
            <CareWeatherGlyph :icon="weather.weatherIcon || 'CLOUDY'" />
          </span>
        </div>
      </div>

      <div class="care__warm">
        <p class="care__warm-title">今天辛苦了</p>
        <p class="care__warm-sub">路虽长远，行则将至。</p>
      </div>

      <CareMetricList :weather="weather" />
    </template>

    <!-- 降级态：只保留关怀语，不展示任何天气数据 -->
    <div v-else class="care__warm">
      <p class="care__warm-title">今天辛苦了</p>
      <p class="care__warm-sub">路虽长远，行则将至。</p>
    </div>
  </aside>
</template>

<style scoped src="./landing-care.css"></style>
