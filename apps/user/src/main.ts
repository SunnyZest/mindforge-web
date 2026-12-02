import { createPinia } from 'pinia'
import { createApp } from 'vue'

// ⚠️ 顺序：先共享的设计 token，再本端自己的全局样式。
//    详见 apps/admin/src/main.ts 的说明。
import '@mindforge/shared/styles'
import './styles/index.css'
import './styles/reveal.css'

import { setupAmbientBackground } from '@mindforge/shared'

import App from './App.vue'
import { vReveal } from './directives/reveal'
import router from './router'
import { useThemeStore } from './stores/theme'

async function bootstrap(): Promise<void> {
  setupAmbientBackground()

  const app = createApp(App)
  const pinia = createPinia()
  app.use(pinia)
  app.use(router)
  app.directive('reveal', vReveal)

  useThemeStore(pinia)

  await router.isReady()
  app.mount('#app')
}

void bootstrap()
