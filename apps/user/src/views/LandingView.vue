<script setup lang="ts">
import LandingCapabilities from '@/features/landing/LandingCapabilities.vue'
import LandingFinalCta from '@/features/landing/LandingFinalCta.vue'
import LandingFlow from '@/features/landing/LandingFlow.vue'
import LandingFooter from '@/features/landing/LandingFooter.vue'
import LandingHero from '@/features/landing/LandingHero.vue'
import LandingNav from '@/features/landing/LandingNav.vue'
import LandingPrinciples from '@/features/landing/LandingPrinciples.vue'

import '@/features/landing/landing.css'
</script>

<template>
  <div class="landing">
    <LandingNav />

    <main id="top">
      <LandingHero />
      <LandingFlow />
      <LandingCapabilities />
      <LandingPrinciples />
      <LandingFinalCta />
    </main>

    <LandingFooter />
  </div>
</template>