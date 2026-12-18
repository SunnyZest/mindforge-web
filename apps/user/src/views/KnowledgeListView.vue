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
  <div class="mf-list-page">
    <header v-reveal="{ duration: 480 }" class="mf-page-head">
      <div>
        <h1 class="mf-page-title">知识库</h1>
        <p class="mf-page-sub">管理你的个人资料库</p>
      </div>

      <div class="mf-page-actions">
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

    <section v-if="!empty" class="mf-section">
      <header class="mf-section__head">
        <span class="mf-section__title">
          全部知识库
          <span class="mf-section__count">{{ total }} 个</span>
        </span>
      </header>

      <div v-loading="loading" class="mf-list">
        <article
          v-for="(kb, idx) in rows"
          :key="kb.id"
          v-reveal="{ delay: (idx % 3) * 55, duration: 500 }"
          class="mf-row mf-row--top"
        >
          <el-icon
            class="mf-row__icon"
            :class="kb.isSystem === 1 ? 'mf-row__icon--primary' : 'mf-row__icon--ai'"
          >
            <Collection />
          </el-icon>
          <div class="mf-row__main">
            <div class="mf-row__title">
              <button type="button" class="mf-row__name" @click="openDetail(kb)">
                {{ kb.name }}
              </button>
              <el-tag v-if="kb.isSystem === 1" type="success" size="small" effect="plain" round>
                官方智库
              </el-tag>
            </div>
            <span class="mf-row__meta">
              {{ kb.documentCount ?? 0 }} 份文档 · 建于 {{ formatDateTime(kb.createdAt) }}
            </span>
            <p v-if="kb.description" class="mf-row__desc">{{ kb.description }}</p>
          </div>

          <div class="mf-row__actions">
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
    </section>

    <EmptyGuidePanel v-if="empty && !hasFilter" title="还没有知识库" tone="blue">
      <template #icon><Collection /></template>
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

    <el-empty v-else-if="empty" class="mf-empty mf-empty--blue" description="没有找到匹配的知识库" />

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

.page__search {
  width: 200px;
}

.mf-row__desc {
  margin: 2px 0 0;
  font-size: var(--mf-font-sm);
  line-height: 1.6;
  color: var(--mf-text-secondary);
}

.page__pager {
  justify-content: flex-end;
}
</style>
