import { afterEach } from 'vitest'

import './helpers'

/**
 * 每个用例后的统一清场：
 *   - localStorage：token / 前端偏好（`mf_chat_enable_agent` 等）会串到下一个用例；
 *   - document.body：组件用例挂载出来的 DOM；
 *   - globalThis.ElMessage 的调用记录由 vitest 的 `clearMocks` 负责，这里不用重复清。
 */
afterEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  document.body.innerHTML = ''
})

/**
 * jsdom 26 的 Blob 还没有 `text()`（浏览器与 Node 的 Blob 都有）。
 * `http.ts` 的错误拦截器会用 `blob.text()` 读二进制接口的错误信封，这里补上等价实现。
 */
if (typeof Blob !== 'undefined' && typeof Blob.prototype.text !== 'function') {
  Object.defineProperty(Blob.prototype, 'text', {
    configurable: true,
    writable: true,
    value(this: Blob): Promise<string> {
      return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result ?? ''))
        reader.onerror = () => reject(reader.error)
        reader.readAsText(this)
      })
    },
  })
}

/**
 * jsdom 缺的两个浏览器 API（Element Plus 组件与消息列表滚动会用到）：
 *   - ResizeObserver：el-select / el-dialog 等响应尺寸变化；
 *   - HTMLElement.prototype.scrollTo：ChatMessageList.scrollToBottom 调用。
 * 只在缺失时补，不覆盖已有实现。
 */
if (typeof globalThis.ResizeObserver === 'undefined') {
  class ResizeObserverStub {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  }
  Object.defineProperty(globalThis, 'ResizeObserver', {
    configurable: true,
    writable: true,
    value: ResizeObserverStub,
  })
}

if (
  typeof HTMLElement !== 'undefined' &&
  typeof HTMLElement.prototype.scrollTo !== 'function'
) {
  Object.defineProperty(HTMLElement.prototype, 'scrollTo', {
    configurable: true,
    writable: true,
    value: () => {},
  })
}
