<script setup lang="ts">
defineProps<{
  title: string
  detail?: string
  elapsed: number
}>()
</script>

<template>
  <div class="wait-state mf-glass-card-interactive">
    <span class="wait-state__spinner" />
    <div class="wait-state__body">
      <p class="wait-state__title">{{ title }}，已用时 {{ elapsed }} 秒</p>
      <p v-if="detail" class="wait-state__detail">{{ detail }}</p>
    </div>
  </div>
</template>

<style scoped>
.wait-state {
  display: flex;
  gap: var(--mf-space-4);
  align-items: center;
  padding: var(--mf-space-5) var(--mf-space-6);
}

.wait-state__spinner {
  flex: none;
  width: 22px;
  height: 22px;
  border: 2px solid var(--mf-glass-border-soft);
  border-top-color: var(--mf-primary);
  border-radius: 50%;
  animation: wait-spin 0.9s linear infinite;
}

@keyframes wait-spin {
  to {
    transform: rotate(360deg);
  }
}

.wait-state__body {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.wait-state__title {
  margin: 0;
  font-size: var(--mf-font-sm);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-primary);
}

.wait-state__detail {
  margin: 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
}
</style>
