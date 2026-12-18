<script setup lang="ts">
import { useLandingActions } from './useLandingActions'

const { isLoggedIn, start, login } = useLandingActions()
</script>

<template>
  <section class="lp-final">
    <div v-reveal="{ duration: 620 }" class="lp-final__inner">
      <h2>下一次求职，不必从零开始。</h2>
      <p>把资料放进来，让每一步都接着上一步。</p>
      <div class="lp-final__actions">
        <button type="button" class="lp-btn lp-btn--primary lp-btn--lg" @click="start">
          {{ isLoggedIn ? '进入工作台' : '免费开始' }}
        </button>
        <button type="button" class="lp-btn lp-btn--ghost lp-btn--lg" @click="login">
          {{ isLoggedIn ? '切换账号' : '已有账号，登录' }}
        </button>
      </div>
    </div>
  </section>
</template>