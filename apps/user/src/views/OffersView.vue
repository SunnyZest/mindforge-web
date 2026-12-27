<script setup lang="ts">
import { Plus, Trophy } from '@element-plus/icons-vue'

import OfferCompareBoard from '@/features/offer/components/OfferCompareBoard.vue'
import OfferDetailDialog from '@/features/offer/components/OfferDetailDialog.vue'
import OfferEmptyGuide from '@/features/offer/components/OfferEmptyGuide.vue'
import OfferFormDialog from '@/features/offer/components/OfferFormDialog.vue'
import OfferMobileList from '@/features/offer/components/OfferMobileList.vue'
import OfferTable from '@/features/offer/components/OfferTable.vue'
import { useOffersPage } from '@/features/offer/composables/useOffersPage'

/**
 * Offer 对比（五维打分表）页面：只负责编排展示。
 * 状态 / 分页 / 5 个对比上限 / 删除与改状态在 features/offer/composables/useOffersPage。
 */
const {
  query,
  rows,
  total,
  loading,
  selectedIds,
  selectionLimit,
  tableRef,
  formVisible,
  editing,
  detailVisible,
  detailOffer,
  isMobile,
  selectedCount,
  canCompare,
  hasFilter,
  search,
  onPageChange,
  onSelectionChange,
  toggleMobileSelect,
  openCreate,
  openDetail,
  openEditFromDetail,
  removeFromDetail,
  setStatus,
  onSaved,
} = useOffersPage()
</script>

<template>
  <div class="page">
    <header v-reveal="{ duration: 480 }" class="page__head">
      <div>
        <h2 class="page__title">Offer 对比</h2>
        <p class="page__desc">按五个维度打分，再按你的重视程度计算综合排名。</p>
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
        <el-select
          v-model="query.status"
          placeholder="状态"
          clearable
          style="width: 140px"
          @change="search"
        >
          <el-option label="考虑中" value="PENDING" />
          <el-option label="已接受" value="ACCEPTED" />
          <el-option label="已拒绝" value="DECLINED" />
        </el-select>
        <el-button @click="search">查询</el-button>
        <span v-if="selectedCount" class="filters__hint">
          已选 {{ selectedCount }} / {{ selectionLimit }} 个用于对比
        </span>
      </div>

      <OfferEmptyGuide v-if="!loading && total === 0 && !hasFilter" @create="openCreate" />

      <template v-else>
        <OfferTable
          v-if="!isMobile"
          ref="tableRef"
          :rows="rows"
          :loading="loading"
          @selection-change="onSelectionChange"
          @detail="openDetail"
          @status="setStatus"
          @create="openCreate"
        />

        <!-- 手机端：列表替代表格，避免固定操作列遮住状态 -->
        <OfferMobileList
          v-else
          :rows="rows"
          :loading="loading"
          :selected-ids="selectedIds"
          :selected-count="selectedCount"
          :selection-limit="selectionLimit"
          @toggle-select="toggleMobileSelect"
          @detail="openDetail"
          @status="setStatus"
          @create="openCreate"
        />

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
    <el-card
      v-if="canCompare"
      v-reveal="{ delay: 80, duration: 500 }"
      class="page__compare"
      shadow="never"
    >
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
    <OfferDetailDialog
      v-model="detailVisible"
      :offer="detailOffer"
      @edit="openEditFromDetail"
      @remove="removeFromDetail"
    />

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
