// 首屏渲染前恢复主题，避免深浅色闪烁（FOUC）。
// 独立成外部脚本是为了让 CSP 可以使用 script-src 'self'（不需要内联脚本）。
try {
  var t = localStorage.getItem('mf_user_theme')
  document.documentElement.setAttribute('data-theme', t === 'light' ? 'light' : 'dark')
} catch (e) {
  document.documentElement.setAttribute('data-theme', 'dark')
}
