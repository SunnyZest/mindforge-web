<script setup lang="ts">
import { PRINCIPLES } from './landingData'
</script>

<template>
  <section id="principles" class="lp-section">
    <header v-reveal="{ duration: 560 }" class="lp-section__head">
      <span class="lp-section__kicker">为什么是 MindForge</span>
      <h2>把 AI 用在该用的地方</h2>
    </header>

    <div class="lp-principles">
      <div
        v-for="(item, index) in PRINCIPLES"
        :key="item.title"
        v-reveal="{ delay: index * 90, duration: 520 }"
        class="lp-principle"
      >
        <b>{{ item.title }}</b>
        <p>{{ item.desc }}</p>
      </div>
    </div>
  </section>
</template>