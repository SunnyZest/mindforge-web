// 首屏渲染前恢复主题，避免深浅色闪烁（FOUC）。
// 独立成外部脚本是为了让 CSP 可以使用 script-src 'self'（不需要内联脚本）。
try {
  var t = localStorage.getItem('mf_admin_theme')
  if (t === 'dark' || t === 'light') document.documentElement.setAttribute('data-theme', t)
} catch (e) {
  /* 隐私模式下 localStorage 可能直接抛错，忽略即可 */
}