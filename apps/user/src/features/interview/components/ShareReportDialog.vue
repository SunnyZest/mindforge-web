<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { InterviewReportVO } from '@mindforge/shared'

/**
 * 面试复盘分享卡片。
 *
 * ★ 纯前端 Canvas 绘制，不依赖后端、不引入 html2canvas：
 *    海报尺寸固定 1080×1440，导出 PNG，可直接保存或粘贴到微信/小红书。
 */
const props = defineProps<{
  report: InterviewReportVO | null
  interviewTitle?: string
}>()

const visible = defineModel<boolean>({ required: true })

const WIDTH = 1080
const HEIGHT = 1440
const FONT = '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif'

const canvasRef = ref<HTMLCanvasElement | null>(null)

const dimensions = computed(() => {
  const r = props.report
  if (!r) return []
  return [
    { label: '技术深度', value: r.technicalScore },
    { label: '沟通表达', value: r.communicationScore },
    { label: '问题解决', value: r.problemSolvingScore },
    { label: '工程规范', value: r.engineeringScore ?? null },
    { label: '岗位契合', value: r.jobFitScore ?? null },
  ].filter((d) => d.value !== null && d.value !== undefined) as { label: string; value: number }[]
})

const fileName = computed(() => {
  const date = props.report?.createdAt
    ? new Date(props.report.createdAt)
    : new Date()
  const ymd = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`
  return `MindForge-面试复盘-${ymd}.png`
})

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number,
                    w: number, h: number, r: number): void {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** 按宽度折行；超过 maxLines 时截断并补省略号 */
function drawWrapped(ctx: CanvasRenderingContext2D, text: string, x: number, y: number,
                     maxWidth: number, lineHeight: number, maxLines: number): number {
  const chars = Array.from(text || '')
  const lines: string[] = []
  let line = ''

  for (const ch of chars) {
    const next = line + ch
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line)
      line = ch
      if (lines.length === maxLines) break
    } else {
      line = next
    }
  }
  if (lines.length < maxLines && line) {
    lines.push(line)
  } else if (lines.length === maxLines && line) {
    lines[maxLines - 1] = lines[maxLines - 1].replace(/[，。；、]$/, '') + '…'
  }

  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineHeight))
  return y + lines.length * lineHeight
}

function dateLabel(): string {
  const date = props.report?.createdAt ? new Date(props.report.createdAt) : new Date()
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`
}

function draw(): void {
  const canvas = canvasRef.value
  const report = props.report
  if (!canvas || !report) return

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // ---- 背景 ----
  const bg = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT)
  bg.addColorStop(0, '#0a1020')
  bg.addColorStop(0.55, '#0d1626')
  bg.addColorStop(1, '#0a1a18')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  const glowTop = ctx.createRadialGradient(880, 100, 0, 880, 100, 560)
  glowTop.addColorStop(0, 'rgba(22,100,255,0.38)')
  glowTop.addColorStop(1, 'rgba(22,100,255,0)')
  ctx.fillStyle = glowTop
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  const glowBottom = ctx.createRadialGradient(140, 1340, 0, 140, 1340, 620)
  glowBottom.addColorStop(0, 'rgba(16,185,129,0.30)')
  glowBottom.addColorStop(1, 'rgba(16,185,129,0)')
  ctx.fillStyle = glowBottom
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  ctx.strokeStyle = 'rgba(255,255,255,0.045)'
  ctx.lineWidth = 1
  for (let x = 60; x < WIDTH; x += 90) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, HEIGHT)
    ctx.stroke()
  }
  for (let y = 60; y < HEIGHT; y += 90) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(WIDTH, y)
    ctx.stroke()
  }

  // ---- 头部 ----
  ctx.fillStyle = 'rgba(255,255,255,0.62)'
  ctx.font = `600 26px ${FONT}`
  ctx.fillText('MINDFORGE AI', 72, 96)

  ctx.textAlign = 'right'
  ctx.fillStyle = 'rgba(255,255,255,0.45)'
  ctx.font = `400 26px ${FONT}`
  ctx.fillText(dateLabel(), WIDTH - 72, 96)
  ctx.textAlign = 'left'

  ctx.fillStyle = '#ffffff'
  ctx.font = `800 62px ${FONT}`
  ctx.fillText('模拟面试复盘', 72, 196)

  ctx.fillStyle = 'rgba(255,255,255,0.82)'
  ctx.font = `500 40px ${FONT}`
  drawWrapped(ctx, props.interviewTitle || 'AI 模拟面试', 72, 270, WIDTH - 144, 54, 2)

  // ---- 分数卡 ----
  roundRect(ctx, 72, 370, WIDTH - 144, 270, 32)
  ctx.fillStyle = 'rgba(255,255,255,0.055)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.10)'
  ctx.lineWidth = 2
  ctx.stroke()

  const overall = report.overallScore === null || report.overallScore === undefined
    ? '-'
    : String(report.overallScore)

  ctx.fillStyle = '#ffffff'
  ctx.font = `800 150px ${FONT}`
  ctx.fillText(overall, 120, 560)

  ctx.fillStyle = 'rgba(255,255,255,0.55)'
  ctx.font = `400 28px ${FONT}`
  ctx.fillText('综合得分', 124, 610)

  dimensions.value.slice(0, 4).forEach((d, i) => {
    const col = i % 2
    const row = Math.floor(i / 2)
    const x = 560 + col * 240
    const y = 440 + row * 100

    ctx.fillStyle = '#ffffff'
    ctx.font = `700 44px ${FONT}`
    ctx.fillText(String(d.value), x, y)

    ctx.fillStyle = 'rgba(255,255,255,0.5)'
    ctx.font = `400 22px ${FONT}`
    ctx.fillText(d.label, x, y + 30)
  })

  // ---- 做得好的 ----
  ctx.fillStyle = 'rgba(16,185,129,0.95)'
  ctx.font = `600 26px ${FONT}`
  ctx.fillText('做得好的地方', 72, 700)

  ctx.font = `400 28px ${FONT}`
  let y = 748
  report.strengths.slice(0, 2).forEach((text) => {
    ctx.fillStyle = 'rgba(16,185,129,0.9)'
    ctx.beginPath()
    ctx.arc(84, y - 9, 6, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.86)'
    y = drawWrapped(ctx, text, 108, y, WIDTH - 200, 42, 2) + 24
  })

  // ---- 下一步 ----
  const suggestionHeaderY = Math.max(y + 36, 1000)
  ctx.fillStyle = 'rgba(96,165,250,0.95)'
  ctx.font = `600 26px ${FONT}`
  ctx.fillText('下一步怎么练', 72, suggestionHeaderY)

  ctx.font = `400 28px ${FONT}`
  y = suggestionHeaderY + 58
  report.suggestions.slice(0, 2).forEach((text) => {
    ctx.fillStyle = 'rgba(96,165,250,0.9)'
    ctx.beginPath()
    ctx.arc(84, y - 9, 6, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.86)'
    y = drawWrapped(ctx, text, 108, y, WIDTH - 200, 42, 2) + 22
  })

  // ---- 页脚 ----
  ctx.strokeStyle = 'rgba(255,255,255,0.10)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(72, HEIGHT - 130)
  ctx.lineTo(WIDTH - 72, HEIGHT - 130)
  ctx.stroke()

  ctx.fillStyle = 'rgba(255,255,255,0.55)'
  ctx.font = `500 26px ${FONT}`
  ctx.fillText('MindForge AI · 求职全流程智能体', 72, HEIGHT - 78)

  ctx.textAlign = 'right'
  ctx.fillStyle = 'rgba(255,255,255,0.35)'
  ctx.fillText(window.location.host, WIDTH - 72, HEIGHT - 78)
  ctx.textAlign = 'left'
}

function download(): void {
  const canvas = canvasRef.value
  if (!canvas) return
  canvas.toBlob((blob) => {
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName.value
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }, 'image/png')
}

async function copyImage(): Promise<void> {
  const canvas = canvasRef.value
  if (!canvas) return
  try {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!blob) throw new Error('empty')
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
    ElMessage.success('图片已复制，可直接粘贴')
  } catch {
    ElMessage.warning('当前浏览器不支持复制图片，请点「保存图片」')
  }
}

watch(
  () => [visible.value, props.report, props.interviewTitle],
  () => {
    if (visible.value) {
      void nextTick(() => draw())
    }
  },
)
</script>

<template>
  <el-dialog
    v-model="visible"
    title="分享面试复盘"
    width="420px"
    append-to-body
    destroy-on-close
  >
    <div class="share-card">
      <canvas ref="canvasRef" :width="WIDTH" :height="HEIGHT" class="share-card__canvas" />
    </div>

    <template #footer>
      <el-button @click="visible = false">关闭</el-button>
      <el-button @click="copyImage">复制图片</el-button>
      <el-button type="primary" @click="download">保存图片</el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.share-card {
  display: flex;
  justify-content: center;
  max-height: 60vh;
  overflow-y: auto;
  background: #0a1020;
  border-radius: var(--mf-radius-md);
}

.share-card__canvas {
  width: 100%;
  height: auto;
  display: block;
}
</style>
