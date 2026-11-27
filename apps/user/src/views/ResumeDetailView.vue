<script setup lang="ts">
import { Refresh, Back, EditPen, MagicStick, TrendCharts } from '@element-plus/icons-vue'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import {
  BizError,
  formatBytes,
  formatDateTime,
  type ResumeDetailVO,
  type ResumeOptimizeItem,
  type StructuredResume,
} from '@mindforge/shared'

import { resumeApi } from '@/api/resume'
import { useAutoRefresh } from '@/composables/useAutoRefresh'
import {
  ResumeAtsPanel,
  ResumeOptimizePanel,
  ResumeRawViewer,
  ResumeStructuredViewer,
  ResumeStudioDialog,
} from '@/features/resume'

const route = useRoute()
const router = useRouter()

const id = computed(() => String(route.params.id))
const loading = ref(false)
const studioVisible = ref(false)
const detail = ref<ResumeDetailVO | null>(null)

/** 结构化里被点中的字段值 —— 点它就在左边原文里高亮出来 */
const highlight = ref('')
const rawViewerRef = ref<InstanceType<typeof ResumeRawViewer>>()

function fail(e: unknown, fallback: string): void {
  ElMessage.error(e instanceof BizError ? e.message : fallback)
}

async function load(options: { silent?: boolean } = {}): Promise<void> {
  const { silent = false } = options
  if (!silent) loading.value = true
  try {
    detail.value = await resumeApi.detail(id.value)
  } catch (e) {
    if (!silent) fail(e, '加载失败')
  } finally {
    if (!silent) loading.value = false
  }
}

/**
 * 从示例简历进来时，解析可能还没开始（后端置 PARSING 有延迟）。
 * 这个标记让轮询一直等到终态，避免详情页只看到一次 PENDING 就停住。
 * 只认 URL 上的标记，清掉 query 后刷新页面不会重复触发。
 */
const fromSample = ref(route.query.fromSample === '1')

/**
 * 解析接口本身是同步的（实测 10~40 秒才返回），前端不等它，
 * 靠这里 5 秒一轮去看 parseStatus 变了没有。
 */
const {
  active: refreshing,
  exhausted,
  resume,
} = useAutoRefresh({
  shouldContinue: () =>
    detail.value?.parseStatus === 'PARSING' ||
    (fromSample.value &&
      detail.value?.parseStatus !== 'SUCCESS' &&
      detail.value?.parseStatus !== 'FAILED'),
  onRefresh: () => load({ silent: true }),
})

watch(
  () => detail.value?.parseStatus,
  (status) => {
    if (status === 'SUCCESS' && fromSample.value) {
      void router.replace({ name: 'resume-detail', params: { id: id.value } })
    }
  },
)

/** 解析按钮文案：解析中要明确写「在跑」，不然用户会以为按钮坏了 */
const parseText = computed(() => {
  const status = detail.value?.parseStatus
  if (status === 'PARSING') return '解析中…'
  if (status === 'SUCCESS') return '重新解析'
  return '解析'
})

/**
 * 触发解析。
 *
 * ⚠️ 和列表页一致：接口是同步的，一次 10~40 秒，所以不等它返回 ——
 *    先把状态切成 PARSING，交给自动刷新去感知结果。
 */
function onParse(): void {
  if (!detail.value) return
  detail.value.parseStatus = 'PARSING'
  resume()
  ElMessage.info('已开始解析，通常需要 10~40 秒，期间可以继续浏览其他页面')

  resumeApi
    .parse(id.value)
    .then(() => load({ silent: true }))
    .catch((e) => {
      fail(e, '解析失败')
      void load({ silent: true })
    })
}

/** 点结构化里的某个值 → 在原文里定位并高亮 */
function onLocate(value: string | null | undefined): void {
  if (!value) return
  highlight.value = value
  void rawViewerRef.value?.locate(value)
}

/**
 * 一键采纳 AI 改写建议：
 * 1. 在简历原文 (rawContent) 和结构化经历 (structuredJson) 中用 rewritten 替换 original
 * 2. 调用 PUT /api/app/resumes/{id} 持久化保存
 * 3. 自动在左侧原文中高亮刚刚采纳的句子
 */
async function onApplyRewrite(item: ResumeOptimizeItem): Promise<void> {
  if (!detail.value || !item.rewritten) return

  const orig = (item.original ?? '').trim()
  const rewritten = item.rewritten.trim()
  let nextRaw = detail.value.rawContent ?? ''
  let replacedInRaw = false

  if (orig && nextRaw.includes(orig)) {
    nextRaw = nextRaw.replace(orig, rewritten)
    replacedInRaw = true
  } else if (rewritten && !nextRaw.includes(rewritten)) {
    nextRaw = nextRaw ? `${nextRaw}\n${rewritten}` : rewritten
  }

  let nextStructured: StructuredResume | undefined
  if (detail.value.structuredJson) {
    nextStructured = JSON.parse(JSON.stringify(detail.value.structuredJson)) as StructuredResume
    if (orig) {
      if (nextStructured.summary?.includes(orig)) {
        nextStructured.summary = nextStructured.summary.replace(orig, rewritten)
      }
      if (nextStructured.selfEvaluation?.includes(orig)) {
        nextStructured.selfEvaluation = nextStructured.selfEvaluation.replace(orig, rewritten)
      }
      for (const w of nextStructured.workExperience) {
        if (w.description?.includes(orig)) {
          w.description = w.description.replace(orig, rewritten)
        }
      }
      for (const p of nextStructured.projects) {
        if (p.description?.includes(orig)) {
          p.description = p.description.replace(orig, rewritten)
        }
      }
    }
  }

  try {
    const updated = await resumeApi.update(id.value, {
      name: detail.value.name,
      targetPosition: detail.value.targetPosition ?? undefined,
      summary: nextStructured?.summary ?? detail.value.summary ?? undefined,
      rawContent: nextRaw,
      structuredJson: nextStructured,
    })
    detail.value = updated
    ElMessage.success(
      replacedInRaw
        ? '已一键替换到简历原文与结构化内容，可点击右上角导出 PDF'
        : '已采纳并追加到简历内容，可在「在线精修 / 导出 PDF」中微调排版',
    )
    onLocate(rewritten)
  } catch (e) {
    fail(e, '采纳保存失败')
  }
}

function onStudioSaved(updated: ResumeDetailVO): void {
  detail.value = updated
}

function scrollToSection(sectionId: string): void {
  const el = document.getElementById(sectionId)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

// 换简历时清掉高亮
watch(id, () => {
  highlight.value = ''
})

onMounted(load)
</script>

<template>
  <div v-loading="loading" class="page">
    <!-- ---------- 头部 ---------- -->
    <header class="head">
      <el-button text :icon="Back" @click="router.push({ name: 'resumes' })">返回列表</el-button>

      <div class="head__main">
        <h1 class="head__title">{{ detail?.name ?? '简历' }}</h1>
        <p class="head__meta">
          {{ detail?.targetPosition || '未填目标职位' }} · {{ formatBytes(detail?.fileSize) }} ·
          上传于 {{ formatDateTime(detail?.createdAt) }}
        </p>
      </div>

      <div class="head__actions">
        <span v-if="refreshing || exhausted" class="refresh">
          <span class="refresh__dot" :class="{ 'refresh__dot--on': refreshing }" />
          {{ exhausted ? '自动刷新已暂停' : '解析中…' }}
          <el-button v-if="exhausted" link type="primary" @click="resume">继续</el-button>
        </span>

        <el-button
          text
          type="primary"
          :icon="MagicStick"
          :disabled="!detail || detail.parseStatus !== 'SUCCESS'"
          @click="scrollToSection('resume-optimize-section')"
        >
          AI 诊断改写 ▾
        </el-button>

        <el-button
          text
          type="primary"
          :icon="TrendCharts"
          :disabled="!detail || detail.parseStatus !== 'SUCCESS'"
          @click="scrollToSection('resume-ats-section')"
        >
          系统筛选评分 ▾
        </el-button>

        <el-button
          type="primary"
          plain
          :icon="EditPen"
          :disabled="!detail"
          @click="studioVisible = true"
        >
          在线精修 / 导出 PDF
        </el-button>

        <el-button
          :icon="Refresh"
          :disabled="detail?.parseStatus === 'PARSING'"
          @click="onParse"
        >
          {{ parseText }}
        </el-button>
      </div>
    </header>

    <!-- 解析失败提示 -->
    <el-alert
      v-if="detail?.parseStatus === 'FAILED'"
      type="error"
      :closable="false"
      show-icon
      title="解析失败"
      :description="detail.errorMessage || '原因未知，可以点「重试」再试一次'"
    />

    <!-- ---------- 对照区 ---------- -->
    <div class="split">
      <!-- 左：原文 -->
      <ResumeRawViewer
        ref="rawViewerRef"
        :raw-content="detail?.rawContent"
        :highlight="highlight"
      />

      <!-- 右：结构化 -->
      <ResumeStructuredViewer
        :structured-json="detail?.structuredJson"
        :summary="detail?.summary"
        @locate="onLocate"
      />
    </div>

    <!-- ---------- AI 优化 ---------- -->
    <div id="resume-optimize-section">
      <ResumeOptimizePanel
        :resume-id="id"
        :disabled="detail?.parseStatus !== 'SUCCESS'"
        :auto-run="fromSample"
        @apply-rewrite="onApplyRewrite"
      />
    </div>

    <!-- ---------- ATS 关键词跑分 ---------- -->
    <div id="resume-ats-section">
      <ResumeAtsPanel v-if="detail?.parseStatus === 'SUCCESS'" :resume-id="id" />
    </div>

    <!-- ---------- 在线精修与 A4 PDF 导出工作台 ---------- -->
    <ResumeStudioDialog
      v-model="studioVisible"
      :detail="detail"
      @saved="onStudioSaved"
    />
  </div>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-6);
  max-width: 1240px;
  margin: 0 auto;
}

/* ---------- 头部 ---------- */
.head {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-4);
  align-items: center;
}

.head__main {
  flex: 1;
  min-width: 0;
}

.head__title {
  margin: 0 0 var(--mf-space-1);
  font-size: var(--mf-font-xl);
  font-weight: var(--mf-weight-semibold);
  letter-spacing: -0.02em;
}

.head__meta {
  margin: 0;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
  line-height: 1.6;
}

.head__actions {
  display: flex;
  gap: var(--mf-space-3);
  align-items: center;
}

.refresh {
  display: inline-flex;
  gap: var(--mf-space-2);
  align-items: center;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-tertiary);
}

.refresh__dot {
  width: 6px;
  height: 6px;
  background-color: var(--mf-text-tertiary);
  border-radius: 50%;
}

.refresh__dot--on {
  background-color: var(--mf-primary);
  animation: pulse 1.6s ease-in-out infinite;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.35;
  }
}

@media (prefers-reduced-motion: reduce) {
  .refresh__dot--on {
    animation: none;
  }
}

/* ---------- 左右对照 ---------- */
.split {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--mf-space-5);
  align-items: start;
}

@media (width <= 1000px) {
  .split {
    grid-template-columns: 1fr;
  }
}
</style>
