<script setup lang="ts">
import { DocumentAdd, MagicStick, Refresh, Delete, Document } from '@element-plus/icons-vue'
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'

import { BizError, formatBytes, formatDateTime, type ResumeVO } from '@mindforge/shared'

import { resumeApi } from '@/api/resume'
import { useAutoRefresh } from '@/composables/useAutoRefresh'

const router = useRouter()

const loading = ref(false)
const rows = ref<ResumeVO[]>([])
const total = ref(0)
const query = reactive({ page: 1, pageSize: 12 })

/** 正在上传（上传按钮 loading 用） */
const uploading = ref(false)
const fileInput = ref<HTMLInputElement>()

/**
 * 允许的扩展名 —— 和 Java `UploadConstants.RESUME_EXT` 逐字对齐。
 * ⚠️ 前端挡一道只是为了**给个清楚的提示**，不是安全边界（后端才是）。
 *    不一致的话会出现「前端拦下了但后端其实支持」这种莫名其妙的情况。
 */
const ACCEPT = '.pdf,.docx,.txt,.md,.markdown,.html,.htm'

const STATUS_TEXT: Record<string, string> = {
  PENDING: '待解析',
  PARSING: '解析中',
  SUCCESS: '已解析',
  FAILED: '解析失败',
}

const STATUS_TONE: Record<string, 'neutral' | 'warning' | 'success' | 'danger'> = {
  PENDING: 'neutral',
  PARSING: 'warning',
  SUCCESS: 'success',
  FAILED: 'danger',
}

/** 解析按钮的文案：解析中要明确写「在跑」，不然用户会以为按钮坏了 */
function parseButtonText(status: string): string {
  if (status === 'PARSING') return '解析中…'
  if (status === 'FAILED') return '重试解析'
  return '解析'
}

function fail(e: unknown, fallback: string): void {
  ElMessage.error(e instanceof BizError ? e.message : fallback)
}

async function load(options: { silent?: boolean } = {}): Promise<void> {
  const { silent = false } = options
  if (!silent) loading.value = true
  try {
    const data = await resumeApi.page({ page: query.page, pageSize: query.pageSize })
    rows.value = data.records
    total.value = data.total
  } catch (e) {
    // 静默轮询失败不弹提示 —— 网络抖一下就弹红框太吵，下一轮自己会重试
    if (!silent) fail(e, '加载失败')
  } finally {
    if (!silent) loading.value = false
  }
}

/**
 * 有简历正在解析中就自动刷新。
 *
 * ⚠️ 解析接口本身是**同步**的（实测 10~40 秒才返回），前端刻意不等它，
 *    靠这里 5 秒一轮去看 parseStatus 变了没有 —— 否则用户只能盯着一个
 *    转三分钟的按钮，还以为卡死了。
 *    逻辑在 composables/useAutoRefresh.ts（和管理端文档列表共用同一套）。
 */
const {
  active: refreshing,
  exhausted,
  resume,
} = useAutoRefresh({
  shouldContinue: () => rows.value.some((r) => r.parseStatus === 'PARSING'),
  onRefresh: () => load({ silent: true }),
})

// ---------- 上传 ----------
function pickFile(): void {
  fileInput.value?.click()
}

async function onFileChange(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  // ⚠️ 先清空 input 的值：不清的话「选同一个文件第二次」不会触发 change 事件
  //    （浏览器认为值没变），用户会以为按钮坏了。
  input.value = ''
  if (!file) return
  if (file.size === 0) {
    ElMessage.warning('不能上传空文件（0 字节）')
    return
  }

  uploading.value = true
  try {
    const created = await resumeApi.upload(file)
    ElMessage.success('上传成功，接着点「解析」让 AI 读出内容（大约 10~40 秒）')
    await load()
    // 上传完不自动解析 —— 后端刻意把两件事拆开（解析是 10~40 秒的慢接口），
    // 而且让用户显式点一下，他对「要等一会儿」有预期。
    void created
  } catch (e) {
    fail(e, '上传失败')
  } finally {
    uploading.value = false
  }
}

// ---------- 操作 ----------
/**
 * 新用户没有简历时，用内置示例走一遍「上传 → 解析 → 优化」，
 * 目标是 1 分钟内看到第一个真实结果，而不是先花时间准备文件。
 */
async function onTrySample(): Promise<void> {
  if (uploading.value) return
  uploading.value = true
  try {
    const res = await fetch('/sample-resume.md')
    if (!res.ok) throw new Error('示例简历加载失败')
    const text = await res.text()
    const file = new File([text], 'MindForge 示例简历.md', { type: 'text/markdown' })
    const created = await resumeApi.upload(file)
    // 解析是同步慢接口，发出去就跳详情页，由详情页轮询状态
    void resumeApi.parse(created.id).catch(() => {})
    ElMessage.success('示例简历已上传，正在解析')
    await router.push({
      name: 'resume-detail',
      params: { id: created.id },
      query: { fromSample: '1' },
    })
  } catch (e) {
    fail(e, '示例简历加载失败')
  } finally {
    uploading.value = false
  }
}

/**
 * 触发解析。
 *
 * ⚠️ 这个接口是**同步**的，一次 10~40 秒（改之前同一份简历实测 175~195 秒），所以这里**不等它返回**：
 *    后端在调模型之前就把状态置成 PARSING 了，直接把本地状态改掉、交给自动刷新
 *    去感知结果。请求本身不取消 —— 跑完后端照样落库，回来时顺手再刷一次兜底。
 */
function onParse(row: ResumeVO): void {
  // 立刻把这一行切成「解析中」：卡片标签、按钮禁用、顶部「解析中，自动刷新」都会跟着变，
  // 用户点完马上能看到反馈，而不是盯着一个没反应的按钮
  row.parseStatus = 'PARSING'
  // 清掉轮数计数 —— 上一次可能已经刷到上限停了，不重置的话这次不会继续轮询
  resume()
  ElMessage.info('已开始解析，通常需要 10~40 秒，期间可以继续浏览其他页面')

  resumeApi
    .parse(row.id)
    .then(() => load({ silent: true }))
    .catch((e) => {
      // 走到这里说明后端确实失败了（AI 报错 / 请求超时），刷新一下拿真实的失败原因
      fail(e, '解析失败')
      void load({ silent: true })
    })
}

async function onOptimize(row: ResumeVO): Promise<void> {
  // 跳详情页去优化 —— 优化是 100 秒的慢接口，不适合在列表里等
  await router.push({ name: 'resume-detail', params: { id: row.id } })
}

async function onRemove(row: ResumeVO): Promise<void> {
  try {
    await ElMessageBox.confirm(`确定删除简历「${row.name}」？`, '删除确认', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    })
  } catch {
    return // 用户取消
  }

  try {
    await resumeApi.remove(row.id)
    ElMessage.success('已删除')
    // 删的是本页最后一条时要回退一页，否则会停在空页上
    if (rows.value.length === 1 && query.page > 1) query.page -= 1
    await load()
  } catch (e) {
    fail(e, '删除失败')
  }
}

const empty = computed(() => !loading.value && rows.value.length === 0)

onMounted(load)
</script>

<template>
  <div class="mf-list-page">
    <header v-reveal="{ duration: 480 }" class="mf-page-head">
      <div>
        <h1 class="mf-page-title">我的简历</h1>
        <p class="mf-page-sub">管理和优化你的求职简历</p>
      </div>

      <div class="mf-page-actions">
        <!--
          自动刷新指示。只在有简历解析中时才亮 —— 没在解析的时候刷也是白刷。
          复用和管理端文档列表同一套逻辑（composables/useAutoRefresh.ts）。
        -->
        <span v-if="refreshing || exhausted" class="refresh">
          <span class="refresh__dot" :class="{ 'refresh__dot--on': refreshing }" />
          <span class="refresh__text">{{ exhausted ? '自动刷新已暂停' : '解析中，自动刷新' }}</span>
          <el-button v-if="exhausted" link type="primary" @click="resume">继续</el-button>
        </span>

        <!--
          用原生 input[type=file] 而不是 el-upload：
          el-upload 的样式和交互对「单个文件、选完就传」这个场景是过度的，
          而且它要额外拉一批组件 chunk。原生 input 完全够用，行为也更可预期。
        -->
        <input
          ref="fileInput"
          type="file"
          :accept="ACCEPT"
          class="page__file"
          @change="onFileChange"
        />
        <el-button type="primary" :icon="DocumentAdd" :loading="uploading" @click="pickFile">
          上传简历
        </el-button>
      </div>
    </header>

    <section v-if="!empty" class="mf-section">
      <header class="mf-section__head">
        <span class="mf-section__title">
          全部简历
          <span class="mf-section__count">{{ total }} 份</span>
        </span>
      </header>

      <div v-loading="loading" class="mf-list">
        <article
          v-for="(r, idx) in rows"
          :key="r.id"
          v-reveal="{ delay: (idx % 3) * 55, duration: 500 }"
          class="mf-row"
        >
          <el-icon class="mf-row__icon mf-row__icon--copper"><Document /></el-icon>
          <div class="mf-row__main">
            <div class="mf-row__title">
              <button type="button" class="mf-row__name" @click="onOptimize(r)">
                {{ r.name }}
              </button>
              <span class="mf-tag" :class="`mf-tag--${STATUS_TONE[r.parseStatus]}`">
                {{ STATUS_TEXT[r.parseStatus] ?? r.parseStatus }}
              </span>
            </div>
            <span class="mf-row__meta">
              {{ r.targetPosition || '未填目标职位' }} · {{ formatBytes(r.fileSize) }} · 上传于
              {{ formatDateTime(r.createdAt) }}
            </span>
          </div>

          <div class="mf-row__actions resume-actions">
            <!--
            解析按钮的文案随状态变：
              没解析过 → 「解析」
              解析失败 → 「重试解析」
              解析中   → 「解析中…」并禁用（同步接口要跑几十秒，再点只会撞 409）
              已解析   → 走「重新解析」
          -->
            <el-button
              v-if="r.parseStatus !== 'SUCCESS'"
              size="small"
              link
              :icon="Refresh"
              :disabled="r.parseStatus === 'PARSING'"
              @click="onParse(r)"
            >
              {{ parseButtonText(r.parseStatus) }}
            </el-button>
            <el-button v-else size="small" link :icon="Refresh" @click="onParse(r)"
              >重新解析</el-button
            >

            <el-button
              size="small"
              link
              type="primary"
              class="resume-actions__primary"
              :icon="MagicStick"
              :disabled="r.parseStatus !== 'SUCCESS'"
              :title="r.parseStatus !== 'SUCCESS' ? '要先解析才能做 AI 优化' : ''"
              @click="onOptimize(r)"
            >
              AI 优化
            </el-button>

            <span class="resume-actions__divider" aria-hidden="true" />

            <el-button size="small" link type="danger" :icon="Delete" @click="onRemove(r)">
              删除
            </el-button>
          </div>
        </article>
      </div>
    </section>

    <el-empty v-if="empty" class="mf-empty mf-empty--copper" description="还没有简历">
      <div class="empty__actions">
        <el-button type="primary" :icon="DocumentAdd" :loading="uploading" @click="pickFile">
          上传简历
        </el-button>
        <el-button :loading="uploading" @click="onTrySample">用示例简历体验</el-button>
      </div>
    </el-empty>

    <el-pagination
      v-if="total > query.pageSize"
      v-model:current-page="query.page"
      v-model:page-size="query.pageSize"
      :total="total"
      :page-sizes="[12, 24, 48]"
      layout="total, sizes, prev, pager, next"
      class="page__pager"
      @change="() => load()"
    />
  </div>
</template>

<style scoped>
.empty__actions {
  display: flex;
  gap: var(--mf-space-2);
}

/* 原生文件选择器藏起来 —— 点击由「上传简历」按钮转发 */
.page__file {
  display: none;
}

/* ---------- 自动刷新指示 ---------- */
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

/* ---------- 简历行操作：一个主操作 + 次级操作 ---------- */
.resume-actions {
  gap: 6px;
}

.resume-actions :deep(.el-button) {
  height: 28px;
  padding: 0 10px;
  font-size: 12.5px;
  font-weight: var(--mf-weight-medium);
  border: 1px solid transparent;
  border-radius: var(--mf-radius-sm);
}

.resume-actions :deep(.el-button.is-link:hover) {
  background-color: color-mix(in srgb, var(--mf-text-primary) 6%, transparent);
}

/* 次级操作（重新解析）：轻描边按钮，和主操作拉开层级 */
.resume-actions
  :deep(.el-button.is-link:not(.el-button--primary):not(.el-button--danger)):not(.is-disabled) {
  color: var(--mf-text-secondary);
  border-color: var(--mf-border-soft);
}

.resume-actions
  :deep(.el-button.is-link:not(.el-button--primary):not(.el-button--danger):hover) {
  color: var(--mf-text-primary);
  border-color: var(--mf-border-strong);
}

/* 主操作（AI 优化）：AI 紫浅底 + 描边，清晰但不刺眼 */
.resume-actions :deep(.resume-actions__primary) {
  color: var(--mf-ai-text);
  background-color: var(--mf-ai-subtle);
  border-color: color-mix(in srgb, var(--mf-ai) 28%, transparent);
}

.resume-actions :deep(.resume-actions__primary:hover) {
  color: var(--mf-ai-text);
  background-color: color-mix(in srgb, var(--mf-ai) 18%, transparent);
  border-color: color-mix(in srgb, var(--mf-ai) 42%, transparent);
}

.resume-actions :deep(.resume-actions__primary.is-disabled) {
  color: var(--mf-text-tertiary);
  background-color: var(--mf-bg-subtle);
  border-color: var(--mf-border-soft);
}

.resume-actions :deep(.el-button--danger.is-link:hover) {
  color: var(--mf-danger-text);
  background-color: var(--mf-danger-subtle);
}

.resume-actions__divider {
  width: 1px;
  height: 16px;
  margin: 0 2px;
  background-color: var(--mf-border-soft);
}

/* ---------- 简历列表 ---------- */
.page__pager {
  justify-content: flex-end;
}
</style>
