<script setup lang="ts">
import { ArrowRight } from '@element-plus/icons-vue'

import { FLOW } from './landingData'
import { useLandingActions } from './useLandingActions'

const { goPublic } = useLandingActions()
</script>

<template>
  <section id="flow" class="lp-section">
    <header v-reveal="{ duration: 560 }" class="lp-section__head">
      <span class="lp-section__kicker">求职流程</span>
      <h2>从简历到 Offer，一条线走完</h2>
      <p>每一步的数据都来自上一步，不用重复填写，也不会在切换工具时丢掉上下文。</p>
    </header>

    <div class="lp-flow">
      <button
        v-for="step in FLOW"
        :key="step.index"
        v-reveal="{ delay: Number(step.index) * 70, duration: 520 }"
        type="button"
        class="lp-flow__item"
        @click="goPublic(step.path)"
      >
        <span class="lp-flow__index">{{ step.index }}</span>
        <span class="lp-flow__icon"
          ><el-icon><component :is="step.icon" /></el-icon
        ></span>
        <span class="lp-flow__title">{{ step.title }}</span>
        <span class="lp-flow__desc">{{ step.desc }}</span>
        <span class="lp-flow__link">
          了解这一步
          <el-icon><ArrowRight /></el-icon>
        </span>
      </button>
    </div>
  </section>
</template>