<script setup lang="ts">
import { MagicStick, Search } from '@element-plus/icons-vue'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import { BizError, type KnowledgeBaseVO, type SearchHitVO } from '@mindforge/shared'

import { ragApi } from '@/api/chat'
import { knowledgeApi } from '@/api/knowledge'

/**
 * 知识库语义搜索。
 *
 * ★ 与列表页那些「搜职位名/公司名」的关键词搜索不是一回事：
 * 这里走的是**向量语义检索** —— 搜「慢查询怎么排查」能命中写了「索引失效」
 * 的段落，关键词匹配做不到。后端复用 `/app/rag/search`（只检索、不生成回答），
 * 接口本来就有，之前一直没页面用它。
 */

const query = ref('')
const topK = ref(8)
const useRerank = ref(false)
/** 空串 = 全部知识库（后端会并上官方智库） */
const kbId = ref('')

const loading = ref(false)
const searched = ref(false)
const hits = ref<SearchHitVO[]>([])
const reranked = ref(false)
const searchedKbCount = ref(0)
/** 展开完整片段的命中项（默认折叠，避免一屏全是长文） */
const expanded = reactive<Record<string, boolean>>({})

const kbs = ref<KnowledgeBaseVO[]>([])

async function loadKbs(): Promise<void> {
  try {
    const data = await knowledgeApi.page({ page: 1, pageSize: 100 })
    kbs.value = data.records
  } catch {
    // 知识库列表拉不到不影响搜索（不选库就是搜全部），静默
  }
}

/** 搜索请求序号：切换筛选条件会连续触发搜索，只认最后一次响应 */
let searchSeq = 0

async function doSearch(): Promise<void> {
  const q = query.value.trim()
  if (!q) {
    ElMessage.warning('请输入要搜索的内容')
    return
  }

  const seq = ++searchSeq
  loading.value = true
  try {
    const data = await ragApi.search({
      query: q,
      topK: topK.value,
      enableRerank: useRerank.value,
      // 不选库就不传 —— 后端按「我的全部知识库 + 官方智库」搜
      knowledgeBaseId: kbId.value || undefined,
    })
    // 期间又发起了新的搜索，这份响应已经过期，丢掉
    if (seq !== searchSeq) return
    hits.value = data.results
    reranked.value = data.reranked
    searchedKbCount.value = data.searchedKbCount
    searched.value = true
    Object.keys(expanded).forEach((k) => delete expanded[k])
  } catch (e) {
    if (seq !== searchSeq) return
    ElMessage.error(e instanceof BizError ? e.message : '搜索失败')
  } finally {
    if (seq === searchSeq) loading.value = false
  }
}

function onClear(): void {
  query.value = ''
  hits.value = []
  searched.value = false
}

/**
 * 把 Markdown 正文清洗成适合搜索片段展示的纯文本。
 *
 * 知识库文档大多是 Markdown，搜索命中片段里如果直接展示原文，会出现
 * `[标题](url)`、`**粗体**`、行首 `>` / `#` 等语法，既占地方又影响阅读。
 * 这里只做展示层清洗：链接保留可读标题、丢掉 URL，其余语法符号也一并去掉。
 */
function stripMarkdown(content: string): string {
  let text = content

  // 图片与链接：保留可读文本，丢掉 URL
  // 链接文字里不允许再出现 [ ]，避免把外层面包屑的 [ 误当成链接起点
  for (let i = 0; i < 3; i += 1) {
    text = text
      .replace(/!\[([^\[\]]*)\]\((?:[^()]|\([^()]*\))*\)/g, '$1')
      .replace(/\[([^\[\]]+)\]\((?:[^()]|\([^()]*\))*\)/g, '$1')
  }

  // 行首面包屑 [A > B > C] 去掉外层方括号
  text = text.replace(/^\[([^\]\n]*\s>\s[^\]\n]*)\]\s*/gm, '$1 ')

  // 裸 URL
  text = text.replace(/https?:\/\/[^\s)）\]]+/gi, '')

  // 行首 Markdown 标记：标题 / 引用 / 列表 / 代码块围栏
  text = text
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/^\s{0,3}(?:[-*+]|\d+\.)\s+/gm, '')
    .replace(/^\s*```.*$/gm, '')

  // 行内强调 / 代码 / 删除线
  text = text
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .replace(/\*([^*\n]+)\*/g, '$1')
    .replace(/~~(.+?)~~/g, '$1')
    .replace(/`([^`]+)`/g, '$1')

  // Markdown 表格分隔线
  text = text.replace(/^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/gm, '')

  return text.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim()
}

/**
 * 把命中的关键词高亮出来。
 *
 * ⚠️ <b>先转义再插标签</b>，顺序不能反：文档正文是用户上传的内容，
 * 直接 v-html 拼接等于开了 XSS 的口子。
 *
 * ⚠️ <b>必须按「词」高亮，不能拿整句去匹配</b>：这是<b>语义</b>检索 ——
 * 搜「Java 为什么能跨平台」命中的正文里根本没有这句话（命中靠的是向量相似度），
 * 拿整句做正则结果就是一条都不亮。所以按空白/标点拆成词，逐个高亮。
 */
function highlighted(content: string | null): string {
  if (!content) return ''
  const escaped = escapeHtml(stripMarkdown(content))

  const terms = tokenize(query.value)
  if (terms.length === 0) return escaped

  // 长的排前面：先匹配长词，避免短词把长词切碎（"Java" 先匹配会把 "JavaScript" 切开）
  const pattern = [...terms]
    .sort((a, b) => b.length - a.length)
    .map((t) => escapeHtml(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|')

  return escaped.replace(new RegExp(pattern, 'gi'), (m) => `<mark class="hit__mark">${m}</mark>`)
}

/** 查询 → 高亮用的词。丢掉单字（「的」「了」会满屏高亮，反而看不清命中在哪） */
function tokenize(text: string): string[] {
  return text
    .trim()
    .split(/[\s,，。、；;：:！!？?（）()[\]【】"'“”]+/)
    .filter((t) => t.length >= 2)
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** 相关度百分比 —— 0~1 的分数直接转成整数百分比更好读 */
function scorePercent(score: number | null): number {
  if (score == null) return 0
  return Math.round(Math.max(0, Math.min(1, score)) * 100)
}

function sourceLabel(hit: SearchHitVO): string {
  const parts: string[] = []
  if (hit.documentName) parts.push(hit.documentName)
  if (hit.chunkIndex != null) parts.push(`第 ${hit.chunkIndex + 1} 段`)
  return parts.join(' · ')
}

const hasResults = computed(() => hits.value.length > 0)

const route = useRoute()

/** 顶栏搜索框把关键词放在 ?q=，进页面直接出结果 */
function applyRouteQuery(): void {
  const raw = route.query.q
  const q = typeof raw === 'string' ? raw.trim() : ''
  if (!q) return
  query.value = q
  void doSearch()
}

onMounted(async () => {
  await loadKbs()
  applyRouteQuery()
})

// 已经在搜索页时，从顶栏再搜一次也要刷新结果
watch(
  () => route.query.q,
  () => {
    if (route.name === 'knowledge-search') applyRouteQuery()
  },
)

// 切换知识库 / 返回条数 / 智能排序时自动重搜：
// 用户已经在看结果了，改条件还要再点一次「搜索」很反直觉。
// 未搜索过（还没结果可刷新）时不触发，避免空查询直接弹提示。
watch([kbId, topK, useRerank], () => {
  if (!searched.value || !query.value.trim()) return
  void doSearch()
})
</script>

<template>
  <div class="page">
    <header v-reveal="{ duration: 480 }" class="page__head">
      <div>
        <h2 class="page__title">知识库搜索</h2>
        <p class="page__sub">
          面经、面试题、技术文档都能搜，按意思匹配，不只是关键词
        </p>
      </div>
    </header>

    <!-- ---------- 搜索条件 ---------- -->
    <section v-reveal="{ delay: 60, duration: 500 }" class="search mf-glass">
      <div class="search__row">
        <el-input
          v-model="query"
          size="large"
          placeholder="想查什么？比如「MySQL 索引失效的场景」"
          clearable
          class="search__input"
          @keyup.enter="doSearch"
          @clear="onClear"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-button type="primary" size="large" :loading="loading" @click="doSearch">
          搜索
        </el-button>
      </div>

      <div class="search__row search__row--options">
        <el-select v-model="kbId" placeholder="全部知识库" clearable class="search__kb">
          <el-option label="全部资料（含官方智库）" value="" />
          <el-option
            v-for="kb in kbs"
            :key="kb.id"
            :label="kb.name"
            :value="kb.id"
          />
        </el-select>

        <el-select v-model="topK" class="search__topk">
          <el-option v-for="n in [5, 8, 15, 30]" :key="n" :label="`返回 ${n} 条`" :value="n" />
        </el-select>

        <el-tooltip
          content="开启后会对搜索结果重新排序，更准但稍慢；未配置该项时会自动使用普通排序"
          placement="top"
        >
          <el-checkbox v-model="useRerank" label="智能排序" />
        </el-tooltip>
      </div>
    </section>

    <!-- ---------- 结果 ---------- -->
    <section v-loading="loading" class="result">
      <template v-if="searched">
        <div class="result__meta">
          <span>
            命中 <b>{{ hits.length }}</b> 条
            <template v-if="searchedKbCount > 0">· 已在 {{ searchedKbCount }} 个知识库中检索</template>
          </span>
          <el-tag v-if="reranked" size="small" type="success" effect="plain">
            <el-icon><MagicStick /></el-icon>
            已优化排序
          </el-tag>
        </div>

        <el-empty v-if="!hasResults" description="没有找到相关内容，换个说法试试" />

        <ul v-else class="hits">
          <li
            v-for="(hit, idx) in hits"
            :key="hit.chunkId"
            v-reveal="{ delay: Math.min(idx, 5) * 55, duration: 460, direction: 'left' }"
            class="hit"
          >
            <div class="hit__head">
              <div class="hit__source">
                <span class="hit__doc">{{ hit.documentName }}</span>
                <el-tag v-if="hit.fromSystemKb" size="small" type="warning" effect="plain">
                  官方智库
                </el-tag>
                <el-tag v-else-if="hit.knowledgeBaseName" size="small" effect="plain">
                  {{ hit.knowledgeBaseName }}
                </el-tag>
                <span class="hit__chunk">第 {{ (hit.chunkIndex ?? 0) + 1 }} 段</span>
              </div>

              <!-- 相关度：横向小条 + 百分比，比纯数字直观 -->
              <div class="hit__score" :title="`相关度 ${hit.score ?? 0}`">
                <div class="hit__score-bar">
                  <div class="hit__score-fill" :style="{ width: scorePercent(hit.score) + '%' }" />
                </div>
                <span class="hit__score-num">{{ scorePercent(hit.score) }}</span>
              </div>
            </div>

            <div
              class="hit__content"
              :class="{ 'hit__content--expanded': expanded[hit.chunkId] }"
              v-html="highlighted(hit.content)"
            />

            <div class="hit__foot">
              <el-button
                text
                size="small"
                @click="expanded[hit.chunkId] = !expanded[hit.chunkId]"
              >
                {{ expanded[hit.chunkId] ? '收起' : '展开全文' }}
              </el-button>
              <span class="hit__tip">来自《{{ sourceLabel(hit) }}》</span>
            </div>
          </li>
        </ul>
      </template>

      <el-empty v-else description="输入关键词开始搜索" :image-size="110" />
    </section>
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
}

.page__title {
  margin: 0 0 var(--mf-space-1);
  font-size: var(--mf-font-xl);
  font-weight: var(--mf-weight-semibold);
  letter-spacing: -0.02em;
  color: var(--mf-text-primary);
}

.page__sub {
  margin: 0;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
  line-height: 1.6;
}

/* ---------- 搜索条件 ---------- */
.search {
  padding: var(--mf-space-6);
  border-radius: var(--mf-radius-xl);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.03);
}

.search__row {
  display: flex;
  gap: 12px;
}

.search__row--options {
  flex-wrap: wrap;
  align-items: center;
  margin-top: 12px;
}

.search__input {
  flex: 1;
}

.search__kb {
  width: 240px;
}

.search__topk {
  width: 130px;
}

/* ---------- 结果 ---------- */
.result__meta {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-bottom: 12px;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
}

.hits {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 0;
  margin: 0;
  list-style: none;
}

.hit {
  position: relative;
  padding: 14px 16px;
  /* ★ 不用 mf-glass-card-interactive（backdrop-filter）：结果一屏最多 30 条，
     玻璃层数量远超「一屏 ≤ 5~6 个」的上限。鼠标移动时聚光重绘 + 大量模糊层
     会让合成层在截图/录屏时整块发白。内容层本来也该不透明，这里用实色卡片。 */
  background-color: var(--mf-bg-surface);
  border: 1px solid var(--mf-border-soft);
  border-radius: var(--mf-radius-lg);
  box-shadow: var(--mf-shadow-xs);
  transition:
    border-color var(--mf-duration) var(--mf-ease-out),
    box-shadow var(--mf-duration) var(--mf-ease-out),
    transform var(--mf-duration-fast) var(--mf-ease-spring);
}

.hit:hover {
  transform: translateY(-2px);
  border-color: color-mix(in srgb, var(--mf-primary) 35%, var(--mf-border));
  box-shadow: 0 10px 24px rgb(0 122 255 / 8%);
}

.hit__head {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.hit__source {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  min-width: 0;
}

.hit__doc {
  overflow: hidden;
  font-size: var(--mf-font-sm);
  font-weight: 600;
  color: var(--mf-text-primary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.hit__chunk {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.hit__score {
  display: flex;
  flex: none;
  gap: 6px;
  align-items: center;
}

.hit__score-bar {
  width: 56px;
  height: 4px;
  overflow: hidden;
  background-color: var(--mf-bg-hover);
  border-radius: var(--mf-radius-pill);
}

.hit__score-fill {
  height: 100%;
  background-color: var(--mf-primary);
  border-radius: var(--mf-radius-pill);
}

.hit__score-num {
  font-family: var(--mf-font-mono, monospace);
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.hit__content {
  display: -webkit-box;
  overflow: hidden;
  font-size: var(--mf-font-sm);
  line-height: 1.7;
  color: var(--mf-text-secondary);
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
}

.hit__content--expanded {
  display: block;
  overflow: visible;
}

.hit__content :deep(.hit__mark) {
  padding: 0 2px;
  color: var(--mf-text-primary);
  background-color: color-mix(in srgb, var(--mf-warning) 40%, transparent);
  border-radius: 3px;
}

.hit__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 8px;
}

.hit__tip {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}
</style>
