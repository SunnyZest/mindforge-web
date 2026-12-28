// 首屏渲染前恢复主题，避免深浅色闪烁（FOUC）。
// 默认浅色（白色）；只有用户明确选过深色才进深色。
// 独立成外部脚本是为了让 CSP 可以使用 script-src 'self'（不需要内联脚本）。
// ⚠️ key 带 v2：旧版默认深色时会把 dark 自动写进 mf_user_theme，
//    升级后换新 key，避免老访客被旧默认值一直锁在深色。
try {
  var t = localStorage.getItem('mf_user_theme_v2')
  document.documentElement.setAttribute('data-theme', t === 'dark' ? 'dark' : 'light')
} catch {
  document.documentElement.setAttribute('data-theme', 'light')
}
