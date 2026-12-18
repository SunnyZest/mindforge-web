import { computed } from 'vue'
import { useRouter } from 'vue-router'

import { useAuthStore } from '@/stores/auth'

export function useLandingActions() {
  const router = useRouter()
  const auth = useAuthStore()
  const isLoggedIn = computed(() => auth.isLoggedIn)

  function start(): void {
    void router.push(isLoggedIn.value ? { name: 'workspace' } : { name: 'register' })
  }

  function login(): void {
    void router.push({ name: 'login' })
  }

  function goWorkspace(): void {
    void router.push({ name: 'workspace' })
  }

  function goPublic(path: string): void {
    void router.push(isLoggedIn.value ? path : { name: 'login', query: { redirect: path } })
  }

  function scrollTo(id: string): void {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return { isLoggedIn, start, login, goWorkspace, goPublic, scrollTo }
}