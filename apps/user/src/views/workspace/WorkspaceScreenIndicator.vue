<script setup lang="ts">
defineProps<{
  activeScreen: number
  screens: Array<{ id: string; label: string; tag: string }>
}>()

const emit = defineEmits<{
  (e: 'select', index: number): void
}>()
</script>

<template>
  <aside class="ws-indicator" aria-label="屏幕切换导航">
    <div
      v-for="(screen, index) in screens"
      :key="screen.id"
      class="ws-indicator__item"
      :class="{ 'is-active': activeScreen === index }"
      @click="emit('select', index)"
    >
      <div class="ws-indicator__dot" />
      <span class="ws-indicator__label">
        <span class="ws-indicator__tag">{{ screen.tag }}</span>
        {{ screen.label }}
      </span>
    </div>
  </aside>
</template>

<style scoped>
.ws-indicator {
  position: fixed;
  right: 28px;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  flex-direction: column;
  gap: 16px;
  z-index: 90;
  pointer-events: auto;
}

.ws-indicator__item {
  display: flex;
  align-items: center;
  flex-direction: row-reverse;
  gap: 12px;
  cursor: pointer;
  padding: 4px 0;
}

.ws-indicator__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--mf-text-tertiary);
  opacity: 0.35;
  transition: all 0.35s cubic-bezier(0.16, 1, 0.3, 1);
}

.ws-indicator__label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: var(--mf-weight-semibold);
  color: var(--mf-text-secondary);
  opacity: 0;
  transform: translateX(10px);
  transition: all 0.25s ease;
  white-space: nowrap;
  pointer-events: none;
  background: color-mix(in srgb, var(--mf-bg-surface) 65%, transparent);
  padding: 4px 10px;
  border-radius: var(--mf-radius-pill);
  border: 1px solid color-mix(in srgb, var(--mf-border) 40%, transparent);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.04);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.ws-indicator__tag {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px;
  color: var(--mf-primary);
}

.ws-indicator__item:hover .ws-indicator__label {
  opacity: 1;
  transform: translateX(0);
}

.ws-indicator__item.is-active .ws-indicator__dot {
  height: 24px;
  border-radius: 12px;
  background: var(--mf-primary);
  opacity: 1;
  box-shadow: 0 0 14px var(--mf-primary-glow);
}

.ws-indicator__item.is-active .ws-indicator__label {
  opacity: 1;
  color: var(--mf-text-primary);
  transform: translateX(0);
}

@media (max-width: 1024px) {
  .ws-indicator {
    display: none;
  }
}
</style>
