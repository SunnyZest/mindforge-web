<script setup lang="ts">
import { Plus, MagicStick, Edit, Delete, Briefcase } from '@element-plus/icons-vue'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { BizError, formatDateTime, type JobVO } from '@mindforge/shared'

import { jobApi } from '@/api/job'
import JobCalendarBoard from '@/features/job/components/JobCalendarBoard.vue'
import JobFormDialog from '@/features/job/components/JobFormDialog.vue'
import JobKanbanBoard from '@/features/job/components/JobKanbanBoard.vue'

const router = useRouter()
const route = useRoute()

/** 三种视图：投递看板 / 面试日历 / 卡片列表 */
type ViewMode = 'kanban' | 'calendar' | 'grid'

/**
 * 默认模式跟着 `?view=` 走（工作台的统计卡片会带这个参数跳过来）。
 *
 * ⚠️ 只认那三个合法值，其它值（含手敲的 /view=xxx）回落默认 kanban。
 */
function initialViewMode(): ViewMode {
  const v = route.query.view
  return v === 'grid' || v === 'calendar' ? v : 'kanban'
}

const viewMode = ref<ViewMode>(initialViewMode())
const VIEW_MODES: { value: ViewMode; label: string }[] = [
  { value: 'kanban', label: '投递看板' },
  { value: 'calendar', label: '面试日历' },
  { value: 'grid', label: '列表' },
]
const kanbanRef = ref<InstanceType<typeof JobKanbanBoard> | null>(null)
const calendarRef = ref<InstanceType<typeof JobCalendarBoard> | null>(null)

const loading = ref(false)
const rows = ref<JobVO[]>([])
const total = ref(0)
const query = reactive({ page: 1, pageSize: 12, keyword: '' })

/** 正在解析的职位 id —— 解析是【同步接口】，可能要等几十秒 */
const parsing = ref<string | null>(null)

const formVisible = ref(false)
const formJob = ref<JobVO | null>(null)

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

function fail(e: unknown, fallback: string): void {
  ElMessage.error(e instanceof BizError ? e.message : fallback)
}

async function load(): Promise<void> {
  loading.value = true
  try {
    const data = await jobApi.page({
      page: query.page,
      pageSize: query.pageSize,
      keyword: query.keyword.trim() || undefined,
    })
    rows.value = data.records
    total.value = data.total
  } catch (e) {
    fail(e, '加载失败')
  } finally {
    loading.value = false
  }
}

function onSearch(): void {
  if (viewMode.value === 'kanban') {
    void kanbanRef.value?.refresh()
  } else if (viewMode.value === 'calendar') {
    // 日历是本地按关键词过滤，不用重新请求
    void calendarRef.value?.refresh()
  } else {
    query.page = 1
    void load()
  }
}

/** 手动切模式时把状态写进 query —— 刷新和分享链接都能保持 */
watch(viewMode, (mode) => {
  void router.replace({ query: { ...route.query, view: mode } })
})

async function onJobSaved(): Promise<void> {
  await load()
  if (viewMode.value === 'kanban') {
    void kanbanRef.value?.refresh()
  } else if (viewMode.value === 'calendar') {
    // 职位改了公司名/标题，日程卡片上的显示也要跟着变
    void calendarRef.value?.refresh()
  }
}

function onCreate(): void {
  formJob.value = null
  formVisible.value = true
}

function onEdit(row: JobVO): void {
  formJob.value = row
  formVisible.value = true
}

/**
 * 解析。
 *
 * ⚠️ 和简历那边不同 —— 职位的解析是**同步接口**：请求会一直挂到模型出结果
 *    （几十秒），然后直接把解析后的详情返回。所以这里不能用轮询，
 *    只能老老实实等，界面上要给个明确的「正在等」状态。
 */
async function onParse(row: JobVO): Promise<void> {
  parsing.value = row.id
  try {
    await jobApi.parse(row.id)
    ElMessage.success('解析完成')
    await load()
  } catch (e) {
    fail(e, '解析失败')
    // 失败时后端会把 parseStatus 置成 FAILED 并记下原因，刷新一下让用户看到
    await load()
  } finally {
    parsing.value = null
  }
}

async function onRemove(row: JobVO): Promise<void> {
  try {
    await ElMessageBox.confirm(`确定删除职位「${row.title}」？`, '删除确认', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    })
  } catch {
    return // 用户取消
  }

  try {
    await jobApi.remove(row.id)
    ElMessage.success('已删除')
    // 删的是本页最后一条时要回退一页，否则会停在空页上
    if (rows.value.length === 1 && query.page > 1) query.page -= 1
    await load()
  } catch (e) {
    fail(e, '删除失败')
  }
}

// ---------- 批量管理 ----------
const batchMode = ref(false)
const selectedIds = ref<string[]>([])
const batchDeleting = ref(false)

function toggleBatchMode(): void {
  batchMode.value = !batchMode.value
  if (!batchMode.value) {
    selectedIds.value = []
  }
}

function toggleSelect(id: string, checked?: boolean): void {
  const isChecked = checked ?? !selectedIds.value.includes(id)
  if (isChecked) {
    if (!selectedIds.value.includes(id)) {
      selectedIds.value.push(id)
    }
  } else {
    selectedIds.value = selectedIds.value.filter((i) => i !== id)
  }
}

function onCardCheck(id: string, val: unknown): void {
  toggleSelect(id, Boolean(val))
}

function selectAll(): void {
  selectedIds.value = rows.value.map((j) => j.id)
}

function clearSelection(): void {
  selectedIds.value = []
}

async function onBatchDelete(): Promise<void> {
  if (!selectedIds.value.length) return
  const count = selectedIds.value.length
  try {
    await ElMessageBox.confirm(
      `确定批量删除选中的 ${count} 个职位吗？此操作不可恢复。`,
      '批量删除确认',
      {
        type: 'warning',
        confirmButtonText: '删除',
        cancelButtonText: '取消',
      },
    )
  } catch {
    return
  }

  batchDeleting.value = true
  try {
    const results = await Promise.allSettled(selectedIds.value.map((id) => jobApi.remove(id)))
    const successCount = results.filter((r) => r.status === 'fulfilled').length
    ElMessage.success(`已成功删除 ${successCount} 个职位`)
    clearSelection()
    if (rows.value.length === count && query.page > 1) {
      query.page -= 1
    }
    await load()
  } catch (e) {
    fail(e, '批量删除失败')
  } finally {
    batchDeleting.value = false
  }
}

function openDetail(row: JobVO): void {
  void router.push({ name: 'job-detail', params: { id: row.id } })
}

const empty = computed(() => !loading.value && rows.value.length === 0)

onMounted(load)
</script>

<template>
  <div class="mf-list-page">
    <header v-reveal="{ duration: 480 }" class="mf-page-head">
      <div>
        <h1 class="mf-page-title">目标职位</h1>
        <p class="mf-page-sub">管理想投的职位与投递进度</p>
      </div>

      <div class="mf-page-actions">
        <el-input
          v-model="query.keyword"
          placeholder="搜职位或公司"
          clearable
          class="page__search"
          @keyup.enter="onSearch"
          @clear="onSearch"
        />
        <el-button
          v-if="viewMode === 'grid'"
          :type="batchMode ? 'primary' : 'default'"
          @click="toggleBatchMode"
        >
          {{ batchMode ? '退出批量' : '批量管理' }}
        </el-button>
        <el-button type="primary" :icon="Plus" @click="onCreate">添加职位</el-button>
      </div>
    </header>

    <div class="mf-tabs">
      <button
        v-for="mode in VIEW_MODES"
        :key="mode.value"
        type="button"
        class="mf-tabs__item"
        :class="{ 'mf-tabs__item--on': viewMode === mode.value }"
        @click="viewMode = mode.value"
      >
        {{ mode.label }}
      </button>
    </div>

    <!-- ---------- 求职投递看板 CRM ---------- -->
    <JobKanbanBoard
      v-if="viewMode === 'kanban'"
      ref="kanbanRef"
      :keyword="query.keyword"
      @create="onCreate"
    />

    <!-- ---------- 面试日历（笔试/面试时间节点） ---------- -->
    <JobCalendarBoard
      v-else-if="viewMode === 'calendar'"
      ref="calendarRef"
      :keyword="query.keyword"
    />

    <!-- ---------- 传统卡片列表与批量操作 ---------- -->
    <template v-else>
      <div v-if="batchMode" class="batch-bar">
        <span class="batch-bar__tip">
          已选择 <strong>{{ selectedIds.length }}</strong> / {{ rows.length }} 个职位
        </span>
        <div class="batch-bar__actions">
          <el-button size="small" @click="selectAll">全选本页</el-button>
          <el-button size="small" @click="clearSelection">清空已选</el-button>
          <el-button
            type="danger"
            size="small"
            :disabled="selectedIds.length === 0"
            :loading="batchDeleting"
            @click="onBatchDelete"
          >
            批量删除
          </el-button>
        </div>
      </div>

      <section v-if="!empty" class="mf-section">
        <header class="mf-section__head">
          <span class="mf-section__title">
            职位列表
            <span class="mf-section__count">{{ total }} 个</span>
          </span>
        </header>

        <div v-loading="loading" class="mf-list">
          <article
            v-for="(j, idx) in rows"
            :key="j.id"
            v-reveal="{ delay: (idx % 3) * 55, duration: 500 }"
            class="mf-row"
            :class="{
              'mf-row--selected': selectedIds.includes(j.id),
              'mf-row--selectable': batchMode,
            }"
            @click="batchMode ? toggleSelect(j.id) : undefined"
          >
            <el-checkbox
              v-if="batchMode"
              class="mf-row__select"
              :model-value="selectedIds.includes(j.id)"
              @click.stop
              @change="(val: unknown) => onCardCheck(j.id, val)"
            />
            <el-icon class="mf-row__icon mf-row__icon--primary"><Briefcase /></el-icon>
            <div class="mf-row__main">
              <div class="mf-row__title">
                <button type="button" class="mf-row__name" @click="openDetail(j)">
                  {{ j.title }}
                </button>
                <span class="mf-tag" :class="`mf-tag--${STATUS_TONE[j.parseStatus]}`">
                  {{ STATUS_TEXT[j.parseStatus] ?? j.parseStatus }}
                </span>
              </div>
              <span class="mf-row__meta">
                {{ [j.companyName, j.location].filter(Boolean).join(' · ') || '未填公司/地点' }}
                <template v-if="j.experienceRequired"> · {{ j.experienceRequired }}</template>
                <template v-if="j.educationRequired"> · {{ j.educationRequired }}</template>
                · {{ formatDateTime(j.createdAt) }}
              </span>
              <!-- 解析失败要把原因摆出来，别只留一个红标签 -->
              <p v-if="j.parseStatus === 'FAILED'" class="mf-row__err">
                解析失败，点「重试解析」再试一次
              </p>
            </div>

            <div class="mf-row__actions">
              <el-button
                size="small"
                link
                :icon="MagicStick"
                :loading="parsing === j.id"
                :disabled="parsing !== null"
                @click="onParse(j)"
              >
                {{
                  parsing === j.id ? '解析中' : j.parseStatus === 'SUCCESS' ? '重新解析' : '解析'
                }}
              </el-button>
              <el-button
                size="small"
                link
                :icon="Edit"
                :disabled="parsing !== null"
                @click="onEdit(j)"
              >
                编辑
              </el-button>
              <el-button
                size="small"
                link
                type="danger"
                :icon="Delete"
                :disabled="parsing !== null"
                @click="onRemove(j)"
              >
                删除
              </el-button>
            </div>
          </article>
        </div>
      </section>

      <el-empty v-if="empty" class="mf-empty mf-empty--blue" description="还没有职位">
        <el-button type="primary" :icon="Plus" @click="onCreate">添加职位</el-button>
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
    </template>

    <JobFormDialog v-model="formVisible" :job="formJob" @saved="onJobSaved" />
  </div>
</template>

<style scoped>
.page__search {
  width: 200px;
}

.batch-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--mf-space-3) 0;
  border-top: 1px solid var(--mf-border-soft);
  border-bottom: 1px solid var(--mf-border-soft);
}

.batch-bar__tip {
  font-size: var(--mf-font-size-sm);
  color: var(--mf-text-primary);
}

.batch-bar__tip strong {
  color: var(--mf-primary);
}

.batch-bar__actions {
  display: inline-flex;
  align-items: center;
  gap: var(--mf-space-2);
}

/* ---------- 职位列表 ---------- */
.mf-row__err {
  margin: 2px 0 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-danger-text);
}

.page__pager {
  justify-content: flex-end;
}
</style>
