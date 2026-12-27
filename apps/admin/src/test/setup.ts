import { afterEach } from 'vitest'

/**
 * 管理端用例的统一清场。管理端源码里没有用到 auto-import 的 ElMessage / ElMessageBox
 * （都显式 import），所以这里只需要清 localStorage 与挂载出来的 DOM。
 */
afterEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  document.body.innerHTML = ''
})
