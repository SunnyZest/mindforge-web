<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    value: number | null | undefined
    /** 动画时长（毫秒） */
    duration?: number
    /** 保留小数位 */
    decimals?: number
  }>(),
  {
    duration: 950,
    decimals: 0,
  },
)

const rootRef = ref<HTMLElement | null>(null)
const display = ref('0')
const hasEntered = ref(false)
let rafId: number | null = null
let observer: IntersectionObserver | null = null

function formatNum(n: number): string {
  if (props.decimals > 0) return n.toFixed(props.decimals)
  return String(Math.round(n))
}

function animateTo(targetRaw: number | null | undefined): void {
  if (rafId !== null) {
    cancelAnimationFrame(rafId)
    rafId = null
  }

  const target = Number(targetRaw ?? 0)
  if (!Number.isFinite(target) || target === 0) {
    display.value = formatNum(0)
    return
  }

  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (reduced) {
    display.value = formatNum(target)
    return
  }

  const start = performance.now()
  const dur = Math.max(200, props.duration)

  function step(now: number): void {
    const p = Math.min(1, (now - start) / dur)
    // easeOutExpo —— 开头轻快、结尾极其顺滑地停在目标值
    const eased = p === 1 ? 1 : 1 - Math.pow(2, -10 * p)
    display.value = formatNum(target * eased)
    if (p < 1) {
      rafId = requestAnimationFrame(step)
    } else {
      rafId = null
    }
  }

  rafId = requestAnimationFrame(step)
}

watch(
  () => props.value,
  (val) => {
    if (hasEntered.value) animateTo(val)
  },
)

onMounted(() => {
  if (typeof IntersectionObserver === 'undefined' || !rootRef.value) {
    hasEntered.value = true
    animateTo(props.value)
    return
  }

  observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        hasEntered.value = true
        animateTo(props.value)
        observer?.disconnect()
        observer = null
      }
    },
    { threshold: 0.2 },
  )
  observer.observe(rootRef.value)
})

onUnmounted(() => {
  observer?.disconnect()
  if (rafId !== null) cancelAnimationFrame(rafId)
})
</script>

<template>
  <span ref="rootRef" class="anim-num">{{ display }}</span>
</template>

<style scoped>
.anim-num {
  font-variant-numeric: tabular-nums;
}
</style>
