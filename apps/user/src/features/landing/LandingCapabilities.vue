<script setup lang="ts">
import { ArrowRight } from '@element-plus/icons-vue'

import { CAPABILITIES } from './landingData'
import { useLandingActions } from './useLandingActions'

const { goPublic } = useLandingActions()
</script>

<template>
  <section id="capabilities" class="lp-section">
    <header v-reveal="{ duration: 560 }" class="lp-section__head">
      <span class="lp-section__kicker">功能</span>
      <h2>需要的工具，已经放在一起</h2>
      <p>不是把功能堆在一个页面，而是围绕一次完整的求职过程设计。</p>
    </header>

    <div class="lp-capabilities">
      <button
        v-for="(item, index) in CAPABILITIES"
        :key="item.title"
        v-reveal="{ delay: (index % 3) * 80, duration: 520 }"
        type="button"
        class="lp-capability"
        @click="goPublic(item.path)"
      >
        <span class="lp-capability__icon" :class="`lp-capability__icon--${item.tone}`"
          ><el-icon><component :is="item.icon" /></el-icon
        ></span>
        <span class="lp-capability__body">
          <b>{{ item.title }}</b>
          <small>{{ item.desc }}</small>
        </span>
        <el-icon class="lp-capability__arrow"><ArrowRight /></el-icon>
      </button>
    </div>
  </section>
</template>