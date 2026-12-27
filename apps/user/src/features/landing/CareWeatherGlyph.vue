<script setup lang="ts">
/**
 * 首页天气关怀卡片的天气图标（纯 SVG，不依赖 emoji / 图片资源）。
 * prop 来自后端 weatherIcon 字段；未知值兜底成多云。
 */
defineProps<{
  icon: string
}>()
</script>

<template>
  <svg class="glyph" viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <!-- 晴 -->
    <g v-if="icon === 'SUNNY'">
      <circle cx="32" cy="32" r="11.5" class="fill-sun" />
      <g class="stroke-ray" stroke-width="3.4" stroke-linecap="round">
        <line x1="32" y1="8" x2="32" y2="14" />
        <line x1="32" y1="50" x2="32" y2="56" />
        <line x1="8" y1="32" x2="14" y2="32" />
        <line x1="50" y1="32" x2="56" y2="32" />
        <line x1="15" y1="15" x2="19.3" y2="19.3" />
        <line x1="44.7" y1="44.7" x2="49" y2="49" />
        <line x1="49" y1="15" x2="44.7" y2="19.3" />
        <line x1="19.3" y1="44.7" x2="15" y2="49" />
      </g>
    </g>

    <!-- 晴间多云 -->
    <g v-else-if="icon === 'PARTLY_CLOUDY'">
      <circle cx="23" cy="23" r="8.5" class="fill-sun" />
      <g class="stroke-ray" stroke-width="2.8" stroke-linecap="round">
        <line x1="23" y1="7" x2="23" y2="11" />
        <line x1="7" y1="23" x2="11" y2="23" />
        <line x1="11.7" y1="11.7" x2="14.5" y2="14.5" />
        <line x1="34.3" y1="11.7" x2="31.5" y2="14.5" />
        <line x1="11.7" y1="34.3" x2="14.5" y2="31.5" />
      </g>
      <g class="glyph__float">
        <circle cx="27" cy="40" r="9" class="fill-cloud" />
        <circle cx="37" cy="33" r="12" class="fill-cloud" />
        <circle cx="47" cy="40" r="8" class="fill-cloud" />
        <rect x="21" y="38" width="34" height="13" rx="6.5" class="fill-cloud" />
      </g>
    </g>

    <!-- 多云（一层浅云 + 一层主云） -->
    <g v-else-if="icon === 'CLOUDY'">
      <g opacity="0.55">
        <circle cx="23" cy="29" r="7.5" class="fill-cloud-back" />
        <circle cx="32" cy="24" r="10" class="fill-cloud-back" />
        <circle cx="41" cy="30" r="7" class="fill-cloud-back" />
        <rect x="17" y="28" width="30" height="11" rx="5.5" class="fill-cloud-back" />
      </g>
      <g class="glyph__float">
        <circle cx="25" cy="42" r="9" class="fill-cloud" />
        <circle cx="36" cy="35" r="12.5" class="fill-cloud" />
        <circle cx="46" cy="42" r="8" class="fill-cloud" />
        <rect x="18" y="40" width="36" height="14" rx="7" class="fill-cloud" />
      </g>
    </g>

    <!-- 阴（前后两层云） -->
    <g v-else-if="icon === 'OVERCAST'">
      <g opacity="0.7">
        <circle cx="24" cy="28" r="8" class="fill-cloud-back" />
        <circle cx="34" cy="23" r="10.5" class="fill-cloud-back" />
        <circle cx="43" cy="29" r="7.5" class="fill-cloud-back" />
        <rect x="18" y="27" width="32" height="12" rx="6" class="fill-cloud-back" />
      </g>
      <g class="glyph__float">
        <circle cx="25" cy="43" r="8.5" class="fill-cloud" />
        <circle cx="36" cy="37" r="12" class="fill-cloud" />
        <circle cx="46" cy="43" r="8" class="fill-cloud" />
        <rect x="19" y="41" width="34" height="13" rx="6.5" class="fill-cloud" />
      </g>
    </g>

    <!-- 雾 -->
    <g v-else-if="icon === 'FOG'">
      <g class="glyph__float">
        <circle cx="25" cy="30" r="8.5" class="fill-cloud" />
        <circle cx="36" cy="24" r="11.5" class="fill-cloud" />
        <circle cx="46" cy="31" r="7.5" class="fill-cloud" />
        <rect x="19" y="29" width="34" height="12" rx="6" class="fill-cloud" />
      </g>
      <g class="stroke-fog" stroke-width="3.2" stroke-linecap="round">
        <line x1="16" y1="49" x2="48" y2="49" />
        <line x1="21" y1="55" x2="43" y2="55" />
      </g>
    </g>

    <!-- 雨 -->
    <g v-else-if="icon === 'RAIN'">
      <g class="glyph__float">
        <circle cx="25" cy="32" r="8.5" class="fill-cloud" />
        <circle cx="36" cy="26" r="11.5" class="fill-cloud" />
        <circle cx="46" cy="33" r="7.5" class="fill-cloud" />
        <rect x="19" y="31" width="34" height="12" rx="6" class="fill-cloud" />
      </g>
      <g class="stroke-rain" stroke-width="3.4" stroke-linecap="round">
        <line x1="25" y1="49" x2="22" y2="57" />
        <line x1="35" y1="49" x2="32" y2="57" />
        <line x1="45" y1="49" x2="42" y2="57" />
      </g>
    </g>

    <!-- 雪 -->
    <g v-else-if="icon === 'SNOW'">
      <g class="glyph__float">
        <circle cx="25" cy="32" r="8.5" class="fill-cloud" />
        <circle cx="36" cy="26" r="11.5" class="fill-cloud" />
        <circle cx="46" cy="33" r="7.5" class="fill-cloud" />
        <rect x="19" y="31" width="34" height="12" rx="6" class="fill-cloud" />
      </g>
      <g class="fill-snow">
        <circle cx="23" cy="51" r="2.8" />
        <circle cx="34" cy="55" r="2.8" />
        <circle cx="46" cy="50" r="2.8" />
      </g>
    </g>

    <!-- 雨夹雪 / 冻雨 -->
    <g v-else-if="icon === 'SLEET'">
      <g class="glyph__float">
        <circle cx="25" cy="32" r="8.5" class="fill-cloud" />
        <circle cx="36" cy="26" r="11.5" class="fill-cloud" />
        <circle cx="46" cy="33" r="7.5" class="fill-cloud" />
        <rect x="19" y="31" width="34" height="12" rx="6" class="fill-cloud" />
      </g>
      <g class="stroke-rain" stroke-width="3.4" stroke-linecap="round">
        <line x1="25" y1="49" x2="22" y2="56" />
        <line x1="44" y1="49" x2="41" y2="56" />
      </g>
      <circle cx="34" cy="53" r="2.8" class="fill-snow" />
    </g>

    <!-- 雷阵雨 -->
    <g v-else-if="icon === 'THUNDER'">
      <g class="glyph__float">
        <circle cx="25" cy="30" r="8.5" class="fill-cloud" />
        <circle cx="36" cy="24" r="11.5" class="fill-cloud" />
        <circle cx="46" cy="31" r="7.5" class="fill-cloud" />
        <rect x="19" y="29" width="34" height="12" rx="6" class="fill-cloud" />
      </g>
      <path d="M34 43 L25 55 h6 l-2.5 8 L40 48 h-6 l2.5-5 z" class="fill-bolt" />
    </g>

    <!-- 兜底：多云 -->
    <g v-else>
      <g class="glyph__float">
        <circle cx="25" cy="42" r="9" class="fill-cloud" />
        <circle cx="36" cy="35" r="12.5" class="fill-cloud" />
        <circle cx="46" cy="42" r="8" class="fill-cloud" />
        <rect x="18" y="40" width="36" height="14" rx="7" class="fill-cloud" />
      </g>
    </g>
  </svg>
</template>

<style scoped src="./care-glyph.css"></style>
