<script setup lang="ts">
/**
 * 天气关怀指标条左侧的小图标（空气质量 / 体感 / 紫外线 / 风力）。
 * 纯 SVG，颜色由外层 kind 对应的语义色决定。
 */
defineProps<{
  kind: 'air' | 'feels' | 'uv' | 'wind'
}>()
</script>

<template>
  <span class="metric-icon" :class="`metric-icon--${kind}`">
    <!-- 空气质量：叶子 -->
    <svg v-if="kind === 'air'" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path
        d="M16 2.2C7.6 2.2 2.4 7 2.4 14.6c6.8.9 13.1-3.8 13.6-12.4z"
        fill="currentColor"
        opacity=".9"
      />
      <path
        d="M3.4 15.4c2.8-4.7 6.6-7.7 10.4-9.6"
        stroke="currentColor"
        stroke-width="1.3"
        stroke-linecap="round"
      />
    </svg>

    <!-- 体感：温度计 -->
    <svg v-else-if="kind === 'feels'" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path
        d="M9 2a2 2 0 0 0-2 2v7.1a4 4 0 1 0 4 0V4a2 2 0 0 0-2-2z"
        stroke="currentColor"
        stroke-width="1.6"
        stroke-linejoin="round"
      />
      <circle cx="9" cy="13.4" r="1.9" fill="currentColor" />
      <path d="M9 7v6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
    </svg>

    <!-- 紫外线：太阳 -->
    <svg v-else-if="kind === 'uv'" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <circle cx="9" cy="9" r="3.3" stroke="currentColor" stroke-width="1.6" />
      <path
        d="M9 1.6v2M9 14.4v2M1.6 9h2M14.4 9h2M3.8 3.8l1.4 1.4M12.8 12.8l1.4 1.4M14.2 3.8l-1.4 1.4M5.2 12.8l-1.4 1.4"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
      />
    </svg>

    <!-- 风力：三道风线 -->
    <svg v-else viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path
        d="M1.8 6h8.5a2.3 2.3 0 1 0-2.3-2.4M1.8 9.3h12.4a2.3 2.3 0 1 1-2.3 2.3M1.8 12.6h5.6"
        stroke="currentColor"
        stroke-width="1.6"
        stroke-linecap="round"
      />
    </svg>
  </span>
</template>

<style scoped>
.metric-icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
}

.metric-icon svg {
  width: 14px;
  height: 14px;
}

.metric-icon--air {
  color: var(--mf-success-text);
  background: var(--mf-success-subtle);
}

.metric-icon--feels {
  color: var(--mf-primary-text);
  background: var(--mf-primary-subtle);
}

.metric-icon--uv {
  color: var(--mf-ai-text);
  background: var(--mf-ai-subtle);
}

.metric-icon--wind {
  color: var(--mf-info-text);
  background: var(--mf-info-subtle);
}

@media (max-width: 560px) {
  .metric-icon {
    width: 21px;
    height: 21px;
  }

  .metric-icon svg {
    width: 12px;
    height: 12px;
  }
}
</style>
