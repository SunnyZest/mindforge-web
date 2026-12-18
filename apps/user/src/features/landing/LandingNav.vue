<script setup lang="ts">
import { Menu, Moon, Sunny } from '@element-plus/icons-vue'
import { onMounted, onUnmounted, ref } from 'vue'

import { useThemeStore } from '@/stores/theme'

import { useLandingActions } from './useLandingActions'

const theme = useThemeStore()
const { isLoggedIn, start, login, goWorkspace, scrollTo } = useLandingActions()
const mobileMenuOpen = ref(false)
const navRef = ref<HTMLElement | null>(null)

function navTo(id: string): void {
  mobileMenuOpen.value = false
  scrollTo(id)
}

function onDocumentClick(event: MouseEvent): void {
  if (!mobileMenuOpen.value) return
  const target = event.target as Node | null
  if (target && navRef.value?.contains(target)) return
  mobileMenuOpen.value = false
}

function onDocumentKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && mobileMenuOpen.value) {
    mobileMenuOpen.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', onDocumentClick)
  document.addEventListener('keydown', onDocumentKeydown)
})

onUnmounted(() => {
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onDocumentKeydown)
})
</script>

<template>
  <header ref="navRef" class="lp-nav">
    <a class="lp-brand" href="/" @click.prevent="navTo('top')">
      <span class="lp-brand__mark">M</span>
      <span class="lp-brand__name">MindForge</span>
    </a>

    <nav class="lp-nav__links" aria-label="产品导航">
      <button type="button" @click="navTo('flow')">求职流程</button>
      <button type="button" @click="navTo('capabilities')">功能</button>
      <button type="button" @click="navTo('principles')">为什么是它</button>
    </nav>

    <button
      type="button"
      class="lp-nav__toggle"
      :aria-expanded="mobileMenuOpen"
      aria-haspopup="menu"
      aria-controls="lp-mobile-menu"
      :aria-label="mobileMenuOpen ? '收起产品导航' : '打开产品导航'"
      @click="mobileMenuOpen = !mobileMenuOpen"
    >
      <el-icon><Menu /></el-icon>
      菜单
    </button>

    <div class="lp-nav__actions">
      <template v-if="isLoggedIn">
        <button type="button" class="lp-btn lp-btn--ghost" @click="goWorkspace">进入工作台</button>
      </template>
      <template v-else>
        <button type="button" class="lp-btn lp-btn--ghost" @click="login">登录</button>
        <button type="button" class="lp-btn lp-btn--primary" @click="start">免费开始</button>
      </template>

      <button
        type="button"
        class="lp-icon-btn"
        :title="theme.isDark ? '切换到浅色主题' : '切换到深色主题'"
        :aria-label="theme.isDark ? '切换到浅色主题' : '切换到深色主题'"
        @click="theme.toggle()"
      >
        <el-icon><Sunny v-if="theme.isDark" /><Moon v-else /></el-icon>
      </button>
    </div>

    <div v-if="mobileMenuOpen" id="lp-mobile-menu" class="lp-nav__sheet" role="menu" @click.stop>
      <button type="button" @click="navTo('flow')">求职流程</button>
      <button type="button" @click="navTo('capabilities')">功能</button>
      <button type="button" @click="navTo('principles')">为什么是它</button>
    </div>
  </header>
</template>