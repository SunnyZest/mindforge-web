<script setup lang="ts">
/**
 * 列表区块：区块标题（带数量）+ v-loading 包裹的内容区。
 *
 * 与 `ListPage` 配套使用；加载中只在内容区上盖遮罩，标题和数量仍可见。
 */
withDefaults(
  defineProps<{
    title: string
    count: number
    unit: string
    loading?: boolean
  }>(),
  { loading: false },
)
</script>

<template>
  <section class="mf-section">
    <header class="mf-section__head">
      <span class="mf-section__title">
        {{ title }}
        <span class="mf-section__count">{{ count }} {{ unit }}</span>
      </span>
    </header>

    <div v-loading="loading" class="mf-list">
      <slot />
    </div>
  </section>
</template>
