/**
 * ECharts 主题与辅助配置 —— 专为 Liquid Glass & Apple 设计系统打造
 */

export const APPLE_PALETTE = [
  '#007aff', // Apple System Blue
  '#34c759', // Apple System Green
  '#af52de', // Apple System Purple
  '#ff9500', // Apple System Orange
  '#30b0c7', // Apple System Cyan
  '#ff2d55', // Apple System Pink
  '#5856d6', // Apple System Indigo
  '#ffd60a', // Apple System Yellow
]

export interface ChartTokens {
  primary: string
  ai: string
  accent: string
  success: string
  warning: string
  danger: string
  info: string
  indigo: string
}

function readCssToken(name: string, fallback: string): string {
  if (typeof document === 'undefined') return fallback
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return value || fallback
}

/**
 * ECharts 画布不认 CSS 变量，渲染前把当前主题的语义 token 读成具体色值。
 * 只读取十六进制 token，避免 zrender 解析 `rgb(r g b / a)` 新语法失败。
 */
export function getChartTokens(): ChartTokens {
  return {
    primary: readCssToken('--mf-primary', '#007aff'),
    ai: readCssToken('--mf-ai', '#7c3aed'),
    accent: readCssToken('--mf-accent', '#c24f1f'),
    success: readCssToken('--mf-success', '#34c759'),
    warning: readCssToken('--mf-warning', '#ff9500'),
    danger: readCssToken('--mf-danger', '#ff3b30'),
    info: readCssToken('--mf-info', '#30b0c7'),
    indigo: readCssToken('--mf-indigo', '#4f46e5'),
  }
}

/** 把 #rgb / #rrggbb 转成带透明度的 rgba，供 ECharts 渐变与阴影使用 */
export function withAlpha(color: string, alpha: number): string {
  const hex = color.trim().replace(/^#/, '')
  const full =
    hex.length === 3
      ? hex
          .split('')
          .map((c) => c + c)
          .join('')
      : hex
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return color
  }
  const r = parseInt(full.slice(0, 2), 16)
  const g = parseInt(full.slice(2, 4), 16)
  const b = parseInt(full.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function getGlassTooltipOption(isDark: boolean): Record<string, unknown> {
  return {
    trigger: 'axis',
    backgroundColor: isDark ? 'rgba(28, 28, 30, 0.85)' : 'rgba(255, 255, 255, 0.88)',
    borderColor: isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.08)',
    borderWidth: 1,
    padding: [10, 14],
    textStyle: {
      color: isDark ? '#f5f5f7' : '#1d1d1f',
      fontSize: 12,
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    },
    extraCssText: `
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      box-shadow: 0 12px 32px rgba(0, 0, 0, ${isDark ? '0.45' : '0.12'});
      border-radius: 12px;
    `,
  }
}

export function getPieTooltipOption(isDark: boolean): Record<string, unknown> {
  const base = getGlassTooltipOption(isDark)
  return {
    ...base,
    trigger: 'item',
  }
}

export function getCommonGrid(): Record<string, unknown> {
  return {
    left: '3%',
    right: '4%',
    top: '16%',
    bottom: '4%',
    containLabel: true,
  }
}
