<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string
    description?: string
    tone?: 'blue' | 'purple' | 'copper' | 'green'
  }>(),
  { tone: 'blue' },
)
</script>

<template>
  <div class="empty-guide" :class="`empty-guide--${tone}`">
    <div v-if="$slots.icon" class="empty-guide__aura" aria-hidden="true">
      <el-icon><slot name="icon" /></el-icon>
    </div>
    <div class="empty-guide__head">
      <h3 class="empty-guide__title">{{ title }}</h3>
      <p v-if="description" class="empty-guide__desc">{{ description }}</p>
    </div>

    <div v-if="$slots.default" class="empty-guide__sample">
      <slot />
    </div>

    <div v-if="$slots.actions" class="empty-guide__actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<style scoped>
.empty-guide {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-5);
  padding: var(--mf-space-6) var(--mf-space-4);
}

.empty-guide--blue {
  --empty-tone: var(--mf-primary);
}

.empty-guide--purple {
  --empty-tone: var(--mf-ai);
}

.empty-guide--copper {
  --empty-tone: var(--mf-accent);
}

.empty-guide--green {
  --empty-tone: var(--mf-success);
}

.empty-guide__aura {
  display: grid;
  place-items: center;
  width: 72px;
  height: 72px;
  margin: 0 auto;
  font-size: 32px;
  color: var(--empty-tone);
  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--empty-tone) 18%, transparent) 0%,
    transparent 72%
  );
  border-radius: 50%;
  opacity: 0.9;
}

.empty-guide__head {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-1);
  text-align: center;
}

.empty-guide__title {
  margin: 0;
  font-size: var(--mf-font-lg);
  font-weight: var(--mf-weight-semibold);
  color: var(--mf-text-primary);
}

.empty-guide__desc {
  margin: 0;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
}

.empty-guide__sample {
  width: 100%;
  max-width: 760px;
  margin: 0 auto;
}

.empty-guide__actions {
  display: flex;
  justify-content: center;
}

@media (max-width: 720px) {
  .empty-guide {
    padding: var(--mf-space-6) var(--mf-space-4);
  }
}
</style>