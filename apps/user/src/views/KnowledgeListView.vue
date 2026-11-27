<script setup lang="ts">
import { Plus, Edit, Delete, Collection, ChatDotRound, Right } from '@element-plus/icons-vue'
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'

import { BizError, formatDateTime, type KnowledgeBaseVO } from '@mindforge/shared'

import { knowledgeApi } from '@/api/knowledge'
import EmptyGuidePanel from '@/components/empty/EmptyGuidePanel.vue'
import KnowledgeBaseDialog from '@/features/knowledge/components/KnowledgeBaseDialog.vue'

const router = useRouter()

const loading = ref(false)
const rows = ref<KnowledgeBaseVO[]>([])
const total = ref(0)
const query = reactive({ page: 1, pageSize: 12, keyword: '' })

const dialogVisible = ref(false)
const editing = ref<KnowledgeBaseVO | null>(null)

function fail(e: unknown, fallback: string): void {
  ElMessage.error(e instanceof BizError ? e.message : fallback)
}

async function load(): Promise<void> {
  loading.value = true
  try {
    const data = await knowledgeApi.page({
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
  query.page = 1
  void load()
}

function onCreate(): void {
  editing.value = null
  dialogVisible.value = true
}

function onEdit(row: KnowledgeBaseVO): void {
  editing.value = row
  dialogVisible.value = true
}

function openDetail(row: KnowledgeBaseVO): void {
  void router.push({ name: 'knowledge-detail', params: { id: row.id } })
}

/** 直接拿这个库开一场问答 —— 从「攒资料」到「用资料」的最短路径 */
function startChat(row: KnowledgeBaseVO): void {
  void router.push({ name: 'chat', query: { kb: row.id } })
}

async function onRemove(row: KnowledgeBaseVO): Promise<void> {
  try {
    // ⚠️ 删除会【级联】删掉库下面的文档和对话 —— 必须把后果说清楚，
    //    不能只说「确定删除？」。
    await ElMessageBox.confirm(
      `删除「${row.name}」会连同它下面的 ${row.documentCount ?? 0} 份文档和所有对话一起删掉，且无法恢复。`,
      '删除知识库',
      { type: 'warning', confirmButtonText: '确认删除', cancelButtonText: '取消' },
    )
  } catch {
    return // 用户取消
  }

  try {
    await knowledgeApi.remove(row.id)
    ElMessage.success('已删除')
    if (rows.value.length === 1 && query.page > 1) query.page -= 1
    await load()
  } catch (e) {
    fail(e, '删除失败')
  }
}

const empty = computed(() => !loading.value && rows.value.length === 0)
/** 有搜索词时，“空”是筛选结果为空，不显示新用户示例 */
const hasFilter = computed(() => query.keyword.trim() !== '')

onMounted(load)
</script>

<template>
  <div class="page">
    <header v-reveal="{ duration: 480 }" class="page__head">
      <div>
        <h1 class="page__title">知识库</h1>
        <p class="page__sub">管理你的个人资料库</p>
      </div>

      <div class="page__actions">
        <el-input
          v-model="query.keyword"
          placeholder="搜知识库"
          clearable
          class="page__search"
          @keyup.enter="onSearch"
          @clear="onSearch"
        />
        <el-button type="primary" :icon="Plus" @click="onCreate">新建知识库</el-button>
      </div>
    </header>

    <div v-loading="loading" class="kb-list">
      <article
        v-for="(kb, idx) in rows"
        :key="kb.id"
        v-reveal="{ delay: (idx % 3) * 55, duration: 500 }"
        class="kb-row"
      >
        <el-icon class="kb-row__icon"><Collection /></el-icon>
        <div class="kb-row__main">
          <div class="kb-row__title">
            <button type="button" class="kb-row__name" @click="openDetail(kb)">{{ kb.name }}</button>
            <el-tag v-if="kb.isSystem === 1" type="success" size="small" effect="plain" round>
              官方智库
            </el-tag>
          </div>
          <span class="kb-row__meta">
            {{ kb.documentCount ?? 0 }} 份文档 · 建于 {{ formatDateTime(kb.createdAt) }}
          </span>
          <p v-if="kb.description" class="kb-row__desc">{{ kb.description }}</p>
        </div>

        <div class="kb-row__actions">
          <el-button size="small" link type="primary" :icon="ChatDotRound" @click="startChat(kb)">
            问答
          </el-button>
          <el-button size="small" link :icon="Right" @click="openDetail(kb)">文档</el-button>
          <el-button v-if="kb.isSystem !== 1" size="small" link :icon="Edit" @click="onEdit(kb)">
            编辑
          </el-button>
          <el-button
            v-if="kb.isSystem !== 1"
            size="small"
            link
            type="danger"
            :icon="Delete"
            @click="onRemove(kb)"
          >
            删除
          </el-button>
        </div>
      </article>
    </div>

    <EmptyGuidePanel v-if="empty && !hasFilter" title="还没有知识库">
      <div class="demo-qa">
        <div class="demo-qa__q">MySQL 索引失效的常见场景？</div>
        <div class="demo-qa__a">
          隐式类型转换、在索引列上做函数运算、前导模糊匹配…
          <span class="demo-qa__src">引用自《MySQL 面经》第 3 段 · 示例</span>
        </div>
      </div>
      <template #actions>
        <el-button type="primary" :icon="Plus" @click="onCreate">新建知识库</el-button>
      </template>
    </EmptyGuidePanel>

    <el-empty v-else-if="empty" description="没有找到匹配的知识库" />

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

    <KnowledgeBaseDialog v-model="dialogVisible" :kb="editing" @saved="load" />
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
  flex-wrap: wrap;
  gap: var(--mf-space-4);
  align-items: flex-start;
  justify-content: space-between;
}

.page__title {
  margin: 0 0 var(--mf-space-1);
  font-size: var(--mf-font-xl);
  font-weight: var(--mf-weight-semibold);
  letter-spacing: -0.02em;
}

.page__sub {
  margin: 0;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
  line-height: 1.6;
}

.demo-qa {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-3);
  max-width: 560px;
  margin: 0 auto;
}

.demo-qa__q {
  align-self: flex-end;
  padding: 10px 14px;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-primary);
  background: color-mix(in srgb, var(--mf-primary) 10%, transparent);
  border-radius: var(--mf-radius-lg);
}

.demo-qa__a {
  align-self: flex-start;
  padding: 12px 14px;
  font-size: var(--mf-font-sm);
  line-height: 1.7;
  color: var(--mf-text-secondary);
  background: var(--mf-glass-subtle);
  border: 1px dashed var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-lg);
}

.demo-qa__src {
  display: block;
  margin-top: 6px;
  font-size: 11px;
  color: var(--mf-text-tertiary);
}

.page__actions {
  display: flex;
  gap: var(--mf-space-3);
  align-items: center;
}

.page__search {
  width: 200px;
}

.kb-list {
  display: flex;
  flex-direction: column;
  min-height: 120px;
  border-top: 1px solid var(--mf-border-soft);
}

.kb-row {
  display: flex;
  align-items: flex-start;
  gap: var(--mf-space-4);
  padding: 20px 8px;
  border-bottom: 1px solid var(--mf-border-soft);
  transition: background-color 0.16s ease;
}

.kb-row:hover {
  background: color-mix(in srgb, var(--mf-text-primary) 3%, transparent);
}

.kb-row__icon {
  flex: none;
  margin-top: 2px;
  font-size: 18px;
  color: var(--mf-primary);
}

.kb-row__main {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.kb-row__title {
  display: flex;
  align-items: center;
  gap: var(--mf-space-2);
}

.kb-row__name {
  padding: 0;
  font-size: var(--mf-font-md);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-primary);
  text-align: left;
  cursor: pointer;
  background: none;
  border: none;
}

.kb-row__name:hover {
  color: var(--mf-primary-text);
}

.kb-row__name:focus-visible {
  outline: 2px solid var(--mf-primary);
  outline-offset: 2px;
  border-radius: 4px;
}

.kb-row__meta {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.kb-row__desc {
  margin: 2px 0 0;
  font-size: var(--mf-font-sm);
  line-height: 1.6;
  color: var(--mf-text-secondary);
}

.kb-row__actions {
  display: flex;
  flex: none;
  align-items: center;
  gap: 2px;
}

.kb-row__actions :deep(.el-button + .el-button) {
  margin-left: 0;
}

@media (max-width: 720px) {
  .kb-row {
    flex-wrap: wrap;
  }

  .kb-row__actions {
    width: 100%;
    padding-left: 34px;
  }
}

.page__pager {
  justify-content: flex-end;
}
</style>
