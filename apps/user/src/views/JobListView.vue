<script setup lang="ts">
import { Plus, MagicStick, Edit, Delete, Briefcase } from '@element-plus/icons-vue'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { BizError, formatDateTime, type JobVO } from '@mindforge/shared'

import { jobApi } from '@/api/job'
import ListBatchBar from '@/components/list/ListBatchBar.vue'
import ListPage from '@/components/list/ListPage.vue'
import ListSection from '@/components/list/ListSection.vue'
import { useBatchSelection } from '@/composables/useBatchSelection'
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
const {
  batchMode,
  selectedIds,
  batchDeleting,
  toggleBatchMode,
  toggleSelect,
  onCardCheck,
  selectAll,
  clearSelection,
  onBatchDelete,
} = useBatchSelection({
  rows,
  query,
  remove: (id) => jobApi.remove(id),
  confirmMessage: (count) => `确定批量删除选中的 ${count} 个职位吗？此操作不可恢复。`,
  successMessage: (count) => `已成功删除 ${count} 个职位`,
  reload: load,
})

function openDetail(row: JobVO): void {
  void router.push({ name: 'job-detail', params: { id: row.id } })
}

const empty = computed(() => !loading.value && rows.value.length === 0)

onMounted(load)
</script>

<template>
  <ListPage
    v-model:page="query.page"
    v-model:page-size="query.pageSize"
    title="目标职位"
    subtitle="管理想投的职位与投递进度"
    :total="total"
    :pager="viewMode === 'grid'"
    @change="() => load()"
  >
    <template #actions>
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
    </template>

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
      <ListBatchBar
        v-if="batchMode"
        :selected-count="selectedIds.length"
        :total-count="rows.length"
        unit="个职位"
        :deleting="batchDeleting"
        @select-all="selectAll"
        @clear="clearSelection"
        @remove="onBatchDelete"
      />

      <ListSection v-if="!empty" title="职位列表" :count="total" unit="个" :loading="loading">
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
      </ListSection>

      <el-empty v-if="empty" class="mf-empty mf-empty--blue" description="还没有职位">
        <el-button type="primary" :icon="Plus" @click="onCreate">添加职位</el-button>
      </el-empty>
    </template>

    <JobFormDialog v-model="formVisible" :job="formJob" @saved="onJobSaved" />
  </ListPage>
</template>

<style scoped>
.page__search {
  width: 200px;
}

/* ---------- 职位列表 ---------- */
.mf-row__err {
  margin: 2px 0 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-danger-text);
}

</style>
