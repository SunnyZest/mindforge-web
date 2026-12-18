<script setup lang="ts">
import { ArrowRight, ChatDotRound } from '@element-plus/icons-vue'

import { QUICK_LINKS } from './useWorkspaceDashboard'

const emit = defineEmits<{
  go: [path: string]
  askAgent: []
}>()
</script>

<template>
  <section v-reveal="{ delay: 300, duration: 540 }" class="ws-panel">
    <header class="ws-panel__head">
      <div class="ws-panel__title">
        <h2>快捷入口</h2>
      </div>
    </header>

    <div class="ws-links">
      <button
        v-for="link in QUICK_LINKS"
        :key="link.label"
        type="button"
        class="ws-link"
        @click="emit('go', link.path)"
      >
        <span class="ws-link__icon"
          ><el-icon><component :is="link.icon" /></el-icon
        ></span>
        <span class="ws-link__body">
          <span class="ws-link__title">{{ link.label }}</span>
          <span class="ws-link__desc">{{ link.desc }}</span>
        </span>
        <el-icon class="ws-link__arrow"><ArrowRight /></el-icon>
      </button>
    </div>

    <button type="button" class="ws-agent" @click="emit('askAgent')">
      <el-icon><ChatDotRound /></el-icon>
      <span>让助手基于我的资料给出建议</span>
      <el-icon class="ws-agent__arrow"><ArrowRight /></el-icon>
    </button>
  </section>
</template>