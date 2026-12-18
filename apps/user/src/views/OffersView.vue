<script setup lang="ts">
import { Plus, Trophy } from '@element-plus/icons-vue'
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'

import { BizError, type OfferStatus, type OfferVO } from '@mindforge/shared'

import EmptyGuidePanel from '@/components/empty/EmptyGuidePanel.vue'
import OfferCompareBoard from '@/features/offer/components/OfferCompareBoard.vue'
import OfferFormDialog from '@/features/offer/components/OfferFormDialog.vue'
import { offerApi } from '@/api/offer'

/**
 * Offer 对比（五维打分表）。
 *
 * 纯本地计算的功能：打分是用户自己的事，所以这里没有"AI 一键分析"，
 * 也没有 loading 转圈等待 —— 交互重点在「拖权重滑块 → 排名实时变」。
 */

/** 五个维度的表格列配置（清晰的两字短名 + 表头悬停完整说明） */
const SCORE_HEADS = [
  { key: 'salaryScore', label: '薪资', tooltip: '薪资包满意度（1~10 分）' },
  { key: 'techScore', label: '技术', tooltip: '技术栈发展（1~10 分）' },
  { key: 'brandScore', label: '平台', tooltip: '平台背书（1~10 分）' },
  { key: 'wlbScore', label: '作息', tooltip: '加班强度 / WLB（分越高越轻松）' },
  { key: 'commuteScore', label: '通勤', tooltip: '通勤距离（分越高越方便）' },
] as const

const STATUS_META: Record<OfferStatus, { label: string; type: 'warning' | 'success' | 'info' }> = {
  PENDING: { label: '考虑中', type: 'warning' },
  ACCEPTED: { label: '已接受', type: 'success' },
  DECLINED: { label: '已拒绝', type: 'info' },
}

/** 新用户空状态里的静态示例，不写库、不可交互 */
const DEMO_OFFERS = [
  {
    company: 'A 公司',
    salary: '28 万 / 年',
    scores: [
      { label: '薪资', value: 8 },
      { label: '技术', value: 9 },
      { label: '平台', value: 8 },
      { label: '作息', value: 6 },
      { label: '通勤', value: 7 },
    ],
  },
  {
    company: 'B 公司',
    salary: '32 万 / 年',
    scores: [
      { label: '薪资', value: 9 },
      { label: '技术', value: 7 },
      { label: '平台', value: 9 },
      { label: '作息', value: 5 },
      { label: '通勤', value: 8 },
    ],
  },
]

const query = reactive({
  page: 1,
  pageSize: 20,
  keyword: '',
  status: '' as OfferStatus | '',
})

const rows = ref<OfferVO[]>([])
const total = ref(0)
const loading = ref(false)

const selectedIds = ref<string[]>([])
const selectionLimit = 5
/** 超出上限时要把勾选框退回未选中，得拿到 el-table 实例（类型跟随仓库既有写法） */
const tableRef = ref()

const formVisible = ref(false)
const editing = ref<OfferVO | null>(null)

/** 五维评分详情（表格里不再展示评分列） */
const detailVisible = ref(false)
const detailOffer = ref<OfferVO | null>(null)

/** 手机端用列表替代表格：列再压也会被固定操作列遮住 */
const isMobile = ref(false)
const mobileQuery = window.matchMedia('(max-width: 640px)')
function onMobileChange(e: MediaQueryListEvent): void {
  isMobile.value = e.matches
}

const selectedCount = computed(() => selectedIds.value.length)
const canCompare = computed(() => selectedCount.value >= 2)
/** 有筛选条件时，“空”是筛选结果为空，不是新用户，不该显示示例引导 */
const hasFilter = computed(() => query.keyword.trim() !== '' || query.status !== '')

function fail(e: unknown, fallback: string): void {
  ElMessage.error(e instanceof BizError ? e.message : fallback)
}

async function load(): Promise<void> {
  loading.value = true
  try {
    const data = await offerApi.page({
      page: query.page,
      pageSize: query.pageSize,
      keyword: query.keyword.trim() || undefined,
      status: query.status || undefined,
    })
    rows.value = data.records
    total.value = data.total
  } catch (e) {
    fail(e, '加载失败')
  } finally {
    loading.value = false
  }
}

function search(): void {
  query.page = 1
  load()
}

/**
 * el-table 插槽的 `row` 是 `DefaultRow`（组件库的宽类型），直接传给
 * `(row: OfferVO) => void` 会类型不匹配。这里统一转一次，别在模板里散写断言
 * （散写的话将来改字段名会漏，全在这一个函数里改最稳）。
 */
function asOffer(row: unknown): OfferVO {
  return row as OfferVO
}

function onPageChange(page: number): void {
  query.page = page
  load()
}

/**
 * 多选变化。
 *
 * 后端一次最多对比 5 个。超出时拦下**并把这次勾的复选框退回未选中** ——
 * 只弹提示不改勾选态的话，用户看到的是「明明勾上了、对比却少一个」，
 * 反而更像 bug；静默丢弃同理。
 */
function onSelectionChange(rows_: OfferVO[]): void {
  if (rows_.length > selectionLimit) {
    ElMessage.warning(`一次最多对比 ${selectionLimit} 个 Offer，请先取消一些`)
    // 最后勾的那个就是超限的那个，把它退回未选中
    const overflow = rows_[rows_.length - 1]
    if (overflow) tableRef.value?.toggleRowSelection(overflow, false)
    return
  }
  selectedIds.value = rows_.map((r) => r.id)
}

/** 手机列表的勾选逻辑：与表格共用 selectedIds 和 5 个上限 */
function toggleMobileSelect(row: OfferVO): void {
  if (selectedIds.value.includes(row.id)) {
    selectedIds.value = selectedIds.value.filter((id) => id !== row.id)
    return
  }
  if (selectedIds.value.length >= selectionLimit) {
    ElMessage.warning(`一次最多对比 ${selectionLimit} 个 Offer，请先取消一些`)
    return
  }
  selectedIds.value = [...selectedIds.value, row.id]
}

function openCreate(): void {
  editing.value = null
  formVisible.value = true
}

function openEdit(row: OfferVO): void {
  editing.value = row
  formVisible.value = true
}

function openDetail(row: OfferVO): void {
  detailOffer.value = row
  detailVisible.value = true
}

function openEditFromDetail(): void {
  const row = detailOffer.value
  if (!row) return
  detailVisible.value = false
  openEdit(row)
}

async function removeFromDetail(): Promise<void> {
  const row = detailOffer.value
  if (!row) return
  if (await remove(row)) detailVisible.value = false
}

async function setStatus(row: OfferVO, status: OfferStatus): Promise<void> {
  try {
    await offerApi.updateStatus(row.id, { status })
    ElMessage.success('已更新')
    load()
  } catch (e) {
    fail(e, '更新失败')
  }
}

/** 删除是破坏性且不可恢复的操作 —— 按约定必须二次确认 */
async function remove(row: OfferVO): Promise<boolean> {
  try {
    await ElMessageBox.confirm(`确定删除「${row.companyName}」的 Offer 吗？删除后不可恢复。`, '删除确认', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    })
  } catch {
    return false
  }
  try {
    await offerApi.remove(row.id)
    ElMessage.success('已删除')
    if (selectedIds.value.includes(row.id)) {
      selectedIds.value = selectedIds.value.filter((id) => id !== row.id)
    }
    load()
    return true
  } catch (e) {
    fail(e, '删除失败')
    return false
  }
}

function onSaved(): void {
  load()
}

onMounted(() => {
  isMobile.value = mobileQuery.matches
  mobileQuery.addEventListener('change', onMobileChange)
  void load()
})

onUnmounted(() => {
  mobileQuery.removeEventListener('change', onMobileChange)
})
</script>

<template>
  <div class="page">
    <header v-reveal="{ duration: 480 }" class="page__head">
      <div>
        <h2 class="page__title">Offer 对比</h2>
        <p class="page__desc">
          按五个维度打分，再按你的重视程度计算综合排名。
        </p>
      </div>
      <el-button type="primary" @click="openCreate">
        <el-icon><Plus /></el-icon>
        添加 Offer
      </el-button>
    </header>

    <el-card v-reveal="{ delay: 60, duration: 520 }" class="page__card" shadow="never">
      <div class="filters">
        <el-input
          v-model="query.keyword"
          placeholder="搜索公司 / 岗位"
          clearable
          style="width: 240px"
          @keyup.enter="search"
          @clear="search"
        />
        <el-select v-model="query.status" placeholder="状态" clearable style="width: 140px" @change="search">
          <el-option label="考虑中" value="PENDING" />
          <el-option label="已接受" value="ACCEPTED" />
          <el-option label="已拒绝" value="DECLINED" />
        </el-select>
        <el-button @click="search">查询</el-button>
        <span v-if="selectedCount" class="filters__hint">
          已选 {{ selectedCount }} / {{ selectionLimit }} 个用于对比
        </span>
      </div>

      <EmptyGuidePanel v-if="!loading && total === 0 && !hasFilter" title="还没有 Offer" tone="copper">
        <template #icon><Trophy /></template>
        <div class="demo-offers">
          <div v-for="d in DEMO_OFFERS" :key="d.company" class="demo-offer">
            <span class="demo-offer__tag">示例</span>
            <span class="demo-offer__company">{{ d.company }}</span>
            <span class="demo-offer__salary">{{ d.salary }}</span>
            <div class="demo-offer__scores">
              <div v-for="s in d.scores" :key="s.label" class="demo-offer__score">
                <span class="demo-offer__score-label">{{ s.label }}</span>
                <span class="demo-offer__bar">
                  <i :style="{ width: `${s.value * 10}%` }" />
                </span>
                <span class="demo-offer__score-value">{{ s.value }}</span>
              </div>
            </div>
          </div>
        </div>
        <template #actions>
          <el-button type="primary" :icon="Plus" @click="openCreate">添加第一个 Offer</el-button>
        </template>
      </EmptyGuidePanel>

      <template v-else>
        <el-table
          v-if="!isMobile"
          ref="tableRef"
          :data="rows"
          v-loading="loading"
          @selection-change="onSelectionChange"
        >
        <el-table-column type="selection" width="40" />

        <el-table-column label="公司" min-width="110" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="cell__company">{{ row.companyName }}</span>
          </template>
        </el-table-column>

        <el-table-column label="岗位" min-width="90" show-overflow-tooltip>
          <template #default="{ row }">{{ row.positionName || '—' }}</template>
        </el-table-column>

        <el-table-column label="年薪" width="64" align="center">
          <template #default="{ row }">
            <span v-if="row.salaryAnnual != null">{{ row.salaryAnnual }} 万</span>
            <span v-else class="cell__muted">—</span>
          </template>
        </el-table-column>

        <el-table-column label="状态" width="72" align="center">
          <template #default="{ row }">
            <el-tag :type="STATUS_META[row.status as OfferStatus].type" size="small" effect="light">
              {{ STATUS_META[row.status as OfferStatus].label }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="128" align="center" fixed="right">
          <template #default="{ row }">
            <div class="cell__actions">
              <el-button link type="primary" @click="openDetail(asOffer(row))">详情</el-button>
              <el-button v-if="row.status !== 'ACCEPTED'" link type="primary" @click="setStatus(asOffer(row), 'ACCEPTED')">
                接受
              </el-button>
              <el-button v-if="row.status !== 'DECLINED'" link type="primary" @click="setStatus(asOffer(row), 'DECLINED')">
                拒绝
              </el-button>
            </div>
          </template>
        </el-table-column>

        <template #empty>
          <el-empty description="还没有 Offer，添加两家来对比看看">
            <el-button type="primary" @click="openCreate">添加 Offer</el-button>
          </el-empty>
        </template>
      </el-table>

      <!-- 手机端：列表替代表格，避免固定操作列遮住状态 -->
      <div v-else v-loading="loading" class="offer-list">
        <article v-for="row in rows" :key="row.id" class="offer-row">
          <div class="offer-row__head">
            <el-checkbox
              :model-value="selectedIds.includes(row.id)"
              :disabled="!selectedIds.includes(row.id) && selectedCount >= selectionLimit"
              @change="toggleMobileSelect(asOffer(row))"
            />
            <button type="button" class="offer-row__company" @click="openDetail(asOffer(row))">
              {{ row.companyName }}
            </button>
            <el-tag :type="STATUS_META[row.status as OfferStatus].type" size="small" effect="light">
              {{ STATUS_META[row.status as OfferStatus].label }}
            </el-tag>
          </div>

          <div class="offer-row__meta">
            <span>{{ row.positionName || '未填岗位' }}</span>
            <span v-if="row.salaryAnnual != null">{{ row.salaryAnnual }} 万 / 年</span>
          </div>

          <div class="offer-row__actions">
            <el-button link type="primary" @click="openDetail(asOffer(row))">详情</el-button>
            <el-button v-if="row.status !== 'ACCEPTED'" link type="primary" @click="setStatus(asOffer(row), 'ACCEPTED')">
              接受
            </el-button>
            <el-button v-if="row.status !== 'DECLINED'" link type="primary" @click="setStatus(asOffer(row), 'DECLINED')">
              拒绝
            </el-button>
          </div>
        </article>

        <el-empty
          v-if="!loading && rows.length === 0"
          class="mf-empty mf-empty--copper"
          description="没有找到匹配的 Offer"
        >
          <el-button type="primary" @click="openCreate">添加 Offer</el-button>
        </el-empty>
      </div>

      <div class="page__pager">
        <el-pagination
          :current-page="query.page"
          :page-size="query.pageSize"
          :total="total"
          layout="total, prev, pager, next"
          @current-change="onPageChange"
        />
      </div>
      </template>
    </el-card>

    <!-- 对比区：勾选 2~5 个才出现 -->
    <el-card v-if="canCompare" v-reveal="{ delay: 80, duration: 500 }" class="page__compare" shadow="never">
      <template #header>
        <div class="compare__head">
          <el-icon><Trophy /></el-icon>
          <span>对比 {{ selectedCount }} 个 Offer</span>
          <span class="compare__tip">拖动权重调整排名，仅本次有效</span>
        </div>
      </template>
      <OfferCompareBoard :offer-ids="selectedIds" />
    </el-card>

    <!-- 评分详情：五维打分不进表格，避免窄屏横向滚动 -->
    <el-dialog v-model="detailVisible" width="min(480px, 92vw)">
      <template #header>
        <div v-if="detailOffer" class="detail__head">
          <span class="detail__title">{{ detailOffer.companyName }}</span>
          <el-tag :type="STATUS_META[detailOffer.status].type" size="small" effect="light">
            {{ STATUS_META[detailOffer.status].label }}
          </el-tag>
        </div>
      </template>

      <div v-if="detailOffer" class="detail">
        <div class="detail__meta">
          <span>{{ detailOffer.positionName || '未填岗位' }}</span>
          <span v-if="detailOffer.salaryAnnual != null">{{ detailOffer.salaryAnnual }} 万 / 年</span>
        </div>

        <div class="detail__scores">
          <div v-for="h in SCORE_HEADS" :key="h.key" class="detail__score">
            <span class="detail__label" :title="h.tooltip">{{ h.label }}</span>
            <span class="detail__bar">
              <i :style="{ width: `${detailOffer[h.key] * 10}%` }" />
            </span>
            <span class="detail__value">{{ detailOffer[h.key] }}</span>
          </div>
        </div>
      </div>

      <template #footer>
        <div class="detail__foot">
          <el-button link type="danger" @click="removeFromDetail">删除</el-button>
          <div class="detail__foot-actions">
            <el-button @click="detailVisible = false">关闭</el-button>
            <el-button type="primary" @click="openEditFromDetail">编辑</el-button>
          </div>
        </div>
      </template>
    </el-dialog>

    <OfferFormDialog v-model="formVisible" :offer="editing" @saved="onSaved" />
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

.page__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--mf-space-4);
}

.page__title {
  margin: 0 0 6px;
  font-size: var(--mf-font-xl);
  font-weight: var(--mf-weight-semibold);
  letter-spacing: -0.02em;
}

.page__desc {
  margin: 0;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
  line-height: 1.6;
  max-width: 640px;
}

.page__card {
  flex: none;
}

.page__card :deep(.el-card__body) {
  padding: 0;
}

.demo-offers {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 var(--mf-space-6);
}

.demo-offer {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px 0;
  border-top: 1px solid var(--mf-border-soft);
}

.demo-offer__tag {
  align-self: flex-start;
  font-size: 11px;
  color: var(--mf-text-tertiary);
}

.demo-offer__company {
  font-size: var(--mf-font-sm);
  font-weight: var(--mf-weight-semibold);
  color: var(--mf-text-primary);
}

.demo-offer__salary {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
}

.demo-offer__scores {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 4px;
}

.demo-offer__score {
  display: grid;
  grid-template-columns: 32px 1fr 16px;
  gap: 6px;
  align-items: center;
  font-size: 11px;
  color: var(--mf-text-tertiary);
}

.demo-offer__bar {
  height: 4px;
  overflow: hidden;
  background: var(--mf-bg-subtle);
  border-radius: var(--mf-radius-pill);
}

.demo-offer__bar i {
  display: block;
  height: 100%;
  background: var(--mf-primary);
  border-radius: inherit;
}

.demo-offer__score-value {
  text-align: right;
}

@media (max-width: 720px) {
  .demo-offers {
    grid-template-columns: 1fr;
  }
}


.filters {
  display: flex;
  align-items: center;
  gap: var(--mf-space-3, 12px);
  margin-bottom: var(--mf-space-3, 12px);
  flex-wrap: wrap;
}

.filters__hint {
  font-size: var(--mf-font-xs, 12px);
  color: var(--mf-text-tertiary);
}

.cell__company {
  font-weight: 500;
}

/* 表格列宽压得比较紧，单元格左右留白收小，保证状态标签和行操作不被裁 */
.el-table :deep(.cell) {
  padding: 0 8px;
}

.cell__muted {
  color: var(--mf-text-tertiary);
}

/* ---------- 评分详情弹层 ---------- */
.detail__head {
  display: flex;
  align-items: center;
  gap: var(--mf-space-3);
}

.detail__title {
  font-size: var(--mf-font-lg);
  font-weight: var(--mf-weight-semibold);
  color: var(--mf-text-primary);
}

.detail__meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-4);
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
}

.detail__scores {
  display: flex;
  flex-direction: column;
  margin-top: var(--mf-space-5);
  border-top: 1px solid var(--mf-border-soft);
}

.detail__score {
  display: grid;
  grid-template-columns: 36px minmax(0, 1fr) 24px;
  gap: var(--mf-space-3);
  align-items: center;
  padding: 11px 0;
  border-bottom: 1px solid var(--mf-border-soft);
}

.detail__label {
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
  cursor: help;
}

.detail__bar {
  height: 6px;
  overflow: hidden;
  background: var(--mf-bg-subtle);
  border-radius: var(--mf-radius-pill);
}

.detail__bar i {
  display: block;
  height: 100%;
  background: var(--mf-primary);
  border-radius: inherit;
}

.detail__value {
  font-size: var(--mf-font-sm);
  font-variant-numeric: tabular-nums;
  text-align: right;
  color: var(--mf-text-primary);
}

.detail__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.detail__foot-actions {
  display: flex;
  gap: var(--mf-space-2);
}

.detail__foot-actions :deep(.el-button + .el-button) {
  margin-left: 0;
}

.cell__actions {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  white-space: nowrap;
}

.cell__actions :deep(.el-button + .el-button) {
  margin-left: 0;
}

/* ---------- 手机端列表 ---------- */
.offer-list {
  display: flex;
  flex-direction: column;
  min-height: 120px;
}

.offer-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 14px 0;
  border-bottom: 1px solid var(--mf-border-soft);
}

.offer-row:first-child {
  border-top: 1px solid var(--mf-border-soft);
}

.offer-row__head {
  display: flex;
  align-items: center;
  gap: var(--mf-space-2);
  min-width: 0;
}

.offer-row__company {
  flex: 1;
  min-width: 0;
  padding: 0;
  overflow: hidden;
  font-size: var(--mf-font-md);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-primary);
  text-align: left;
  white-space: nowrap;
  text-overflow: ellipsis;
  cursor: pointer;
  background: none;
  border: none;
}

.offer-row__company:active {
  color: var(--mf-primary);
}

.offer-row__meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-2) var(--mf-space-4);
  padding-left: 26px;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.offer-row__actions {
  display: flex;
  gap: var(--mf-space-2);
  justify-content: flex-end;
}

.offer-row__actions :deep(.el-button + .el-button) {
  margin-left: 0;
}

.page__pager {
  display: flex;
  justify-content: flex-end;
  margin-top: var(--mf-space-3, 12px);
}

.compare__head {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 500;
}

.compare__tip {
  font-size: var(--mf-font-xs, 12px);
  font-weight: 400;
  color: var(--mf-text-tertiary);
}
</style>
