<script setup lang="ts">
import { Check, Download, ZoomIn, ZoomOut } from '@element-plus/icons-vue'

withDefaults(
  defineProps<{
    saving: boolean
    exporting: boolean
    zoomLevel?: number
    showZoom?: boolean
  }>(),
  {
    zoomLevel: 1,
    showZoom: true,
  },
)

const emit = defineEmits<{
  close: []
  print: []
  export: []
  save: []
  zoomIn: []
  zoomOut: []
  resetZoom: []
}>()
</script>

<template>
  <div class="studio-foot">
    <div class="studio-foot__left">
      <span class="studio-foot__tip">
        导出由服务端生成，排版与字体固定，文字可被 ATS 解析
      </span>
      <div v-if="showZoom" class="zoom-controls">
        <el-button
          size="small"
          circle
          :icon="ZoomOut"
          title="缩小预览"
          :disabled="zoomLevel <= 0.6"
          @click="emit('zoomOut')"
        />
        <button
          type="button"
          class="zoom-indicator"
          title="点击重置缩放"
          @click="emit('resetZoom')"
        >
          {{ Math.round(zoomLevel * 100) }}%
        </button>
        <el-button
          size="small"
          circle
          :icon="ZoomIn"
          title="放大预览"
          :disabled="zoomLevel >= 1.4"
          @click="emit('zoomIn')"
        />
      </div>
    </div>

    <div class="studio-foot__btns">
      <el-button @click="emit('close')">关闭</el-button>
      <el-button link @click="emit('print')">打印</el-button>
      <el-button type="success" :icon="Download" :loading="exporting" @click="emit('export')">
        导出 PDF
      </el-button>
      <el-button type="primary" :icon="Check" :loading="saving" @click="emit('save')">
        保存修改到简历库
      </el-button>
    </div>
  </div>
</template>

<style scoped>
.studio-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--mf-space-4);
  flex-wrap: wrap;
}

.studio-foot__left {
  display: flex;
  align-items: center;
  gap: var(--mf-space-3);
  flex-wrap: wrap;
}

.studio-foot__tip {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.zoom-controls {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
  background: var(--mf-glass-tint);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-pill);
}

.zoom-indicator {
  background: none;
  border: none;
  font-size: 11px;
  font-family: var(--mf-font-mono, ui-monospace, monospace);
  font-weight: 600;
  color: var(--mf-text-secondary);
  cursor: pointer;
  padding: 0 4px;
}

.zoom-indicator:hover {
  color: var(--mf-primary);
}

.studio-foot__btns {
  display: flex;
  align-items: center;
  gap: var(--mf-space-2);
}
</style>
