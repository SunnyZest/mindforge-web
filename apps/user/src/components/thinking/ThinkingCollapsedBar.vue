<script setup lang="ts">
import { ArrowRight, Check } from '@element-plus/icons-vue'

defineProps<{
  finalDuration: number
  stagesCount: number
}>()

const emit = defineEmits<{
  expand: []
}>()
</script>

<template>
  <div
    class="cot-collapsed-bar mf-glass-card-interactive"
    @click="emit('expand')"
  >
    <div class="collapsed-left">
      <div class="cot-badge-pulse cot-badge-pulse--done">
        <el-icon><Check /></el-icon>
      </div>
      <div class="collapsed-info">
        <span class="collapsed-title">
          已完成深度思考推理
          <span class="collapsed-time">（用时 {{ finalDuration }} 秒）</span>
        </span>
        <span class="collapsed-tip">包含 {{ stagesCount }} 个阶段推演与事实核验过程</span>
      </div>
    </div>

    <div class="collapsed-right">
      <span class="action-text">展开思考过程</span>
      <el-icon class="arrow-icon"><ArrowRight /></el-icon>
    </div>
  </div>
</template>

<style scoped>
.cot-collapsed-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 18px;
  border-radius: var(--mf-radius-lg);
  border: 1px solid var(--mf-glass-border-soft);
  background: color-mix(in srgb, var(--mf-glass-card) 95%, #34c759 5%);
  cursor: pointer;
  transition:
    transform var(--mf-duration-fast) var(--mf-ease-spring),
    box-shadow var(--mf-duration-fast) var(--mf-ease-out);
}

.cot-collapsed-bar:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 18px rgb(0 0 0 / 8%);
}

.collapsed-left {
  display: flex;
  gap: 12px;
  align-items: center;
}

.cot-badge-pulse {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: var(--mf-radius-md);
  color: #fff;
  font-size: 18px;
}

.cot-badge-pulse--done {
  background: linear-gradient(135deg, #34c759, #30b0c7);
  box-shadow: 0 0 12px rgb(52 199 89 / 32%);
}

.collapsed-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.collapsed-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--mf-text-primary);
}

.collapsed-time {
  font-weight: 500;
  color: var(--mf-success-text);
  font-family: var(--mf-font-mono, ui-monospace, monospace);
}

.collapsed-tip {
  font-size: 11px;
  color: var(--mf-text-tertiary);
}

.collapsed-right {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 500;
  color: var(--mf-primary-text);
}

.arrow-icon {
  transition: transform var(--mf-duration-fast) var(--mf-ease-spring);
}

.cot-collapsed-bar:hover .arrow-icon {
  transform: translateX(4px);
}
</style>
