<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'

const props = defineProps<{
  rawContent: string | null | undefined
  highlight: string
}>()

const rawRef = ref<HTMLElement>()
const notFound = ref(false)

const rawParts = computed(() => {
  const text = props.rawContent ?? ''
  const needle = props.highlight
  if (!text || !needle) return { before: text, hit: '', after: '' }

  const i = text.toLowerCase().indexOf(needle.toLowerCase())
  if (i < 0) return { before: text, hit: '', after: '' }

  return {
    before: text.slice(0, i),
    hit: text.slice(i, i + needle.length),
    after: text.slice(i + needle.length),
  }
})

async function locate(value: string | null | undefined): Promise<void> {
  if (!value) return
  await nextTick()

  if (!rawParts.value.hit) {
    notFound.value = true
    return
  }
  notFound.value = false
  rawRef.value?.querySelector('mark')?.scrollIntoView({ block: 'center', behavior: 'smooth' })
}

defineExpose({ locate })
</script>

<template>
  <section v-reveal="{ duration: 420 }" class="pane">
    <h2 class="pane__title">简历原文</h2>
    <pre ref="rawRef" class="raw">{{ rawParts.before }}<mark
        v-if="rawParts.hit"
        class="raw__hit"
      >{{ rawParts.hit }}</mark>{{ rawParts.after }}</pre>

    <p v-if="notFound && highlight" class="pane__note">
      「{{ highlight }}」在原文里没找到 —— 可能是 AI 归纳过的说法，不是原句照抄。
    </p>
  </section>
</template>

<style scoped>
.pane {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-4);
  padding: var(--mf-space-6);
  background-color: var(--mf-glass-card);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-xl);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.03);
}

.pane__title {
  display: flex;
  gap: var(--mf-space-3);
  align-items: baseline;
  margin: 0;
  font-size: var(--mf-font-sm);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-secondary);
}

.pane__note {
  margin: 0;
  font-size: var(--mf-font-xs);
  line-height: 1.6;
  color: var(--mf-text-tertiary);
}

.raw {
  max-height: 640px;
  margin: 0;
  overflow-y: auto;
  font-family: inherit;
  font-size: var(--mf-font-sm);
  line-height: 1.8;
  color: var(--mf-text-secondary);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.raw__hit {
  padding: 0 2px;
  color: var(--mf-primary-text);
  background-color: var(--mf-primary-subtle);
  border-radius: 2px;
}
</style>
