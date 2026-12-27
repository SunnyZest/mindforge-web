<script setup lang="ts">
import type { CareLineVO } from '@mindforge/shared'

/**
 * 关怀语展示块：标题 + 副句 + 可选的「换一句」小按钮。
 * 完整卡片与降级卡片共用，避免两处文案/动效各写一遍。
 */
defineProps<{
  line: CareLineVO
  canSwap: boolean
}>()

const emit = defineEmits<{
  (e: 'swap'): void
}>()
</script>

<template>
  <div class="care__warm" aria-live="polite">
    <div class="care__warm-head">
      <Transition name="care-swap" mode="out-in">
        <p :key="line.id" class="care__warm-title">{{ line.title }}</p>
      </Transition>
      <button
        v-if="canSwap"
        type="button"
        class="care__swap"
        aria-label="换一句关怀语"
        title="换一句"
        @click="emit('swap')"
      >
        <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path
            d="M13.2 8a5.2 5.2 0 1 1-1.52-3.68"
            stroke="currentColor"
            stroke-width="1.4"
            stroke-linecap="round"
          />
          <path
            d="M12.5 1.8v2.9H9.6"
            stroke="currentColor"
            stroke-width="1.4"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
    </div>

    <Transition name="care-swap" mode="out-in">
      <p :key="line.id" class="care__warm-sub">{{ line.sub }}</p>
    </Transition>
  </div>
</template>

<style scoped>
.care__warm {
  min-width: 0;
}

.care__warm-head {
  display: flex;
  gap: 6px;
  align-items: center;
  min-width: 0;
}

.care__warm-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--mf-text-primary);
  letter-spacing: 0.01em;
}

.care__warm-sub {
  margin: 3px 0 0;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--mf-text-tertiary);
  letter-spacing: 0.02em;
}

.care__swap {
  display: grid;
  flex: none;
  place-items: center;
  width: 20px;
  height: 20px;
  padding: 0;
  color: var(--mf-text-tertiary);
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 50%;
  opacity: 0.6;
  transition:
    opacity 0.18s ease,
    background-color 0.18s ease,
    transform 0.25s ease;
}

.care__swap svg {
  width: 12px;
  height: 12px;
}

.care__swap:hover {
  opacity: 1;
  background: color-mix(in srgb, var(--mf-text-primary) 9%, transparent);
  transform: rotate(45deg);
}

.care__swap:focus-visible {
  outline: 2px solid color-mix(in srgb, var(--mf-primary) 55%, transparent);
  outline-offset: 2px;
}

.care-swap-enter-active,
.care-swap-leave-active {
  transition:
    opacity 0.16s ease,
    transform 0.16s ease;
}

.care-swap-enter-from {
  opacity: 0;
  transform: translateY(3px);
}

.care-swap-leave-to {
  opacity: 0;
  transform: translateY(-2px);
}

@media (prefers-reduced-motion: reduce) {
  .care__swap,
  .care-swap-enter-active,
  .care-swap-leave-active {
    transition: none;
  }
}
</style>
