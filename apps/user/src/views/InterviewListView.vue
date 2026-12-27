<script setup lang="ts">
import { Plus, Delete, Microphone, Right, Notebook } from '@element-plus/icons-vue'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import {
  BizError,
  formatDateTime,
  type InterviewMistakeStatsVO,
  type InterviewStatus,
  type InterviewVO,
} from '@mindforge/shared'

import { interviewApi } from '@/api/interview'
import ListBatchBar from '@/components/list/ListBatchBar.vue'
import ListPage from '@/components/list/ListPage.vue'
import ListSection from '@/components/list/ListSection.vue'
import { useBatchSelection } from '@/composables/useBatchSelection'
import InterviewCreateDialog from '@/features/interview/components/InterviewCreateDialog.vue'
import InterviewMistakeBook from '@/features/interview/components/InterviewMistakeBook.vue'

const router = useRouter()
const route = useRoute()

/**
 * 当前视图：面试列表 / 错题本。
 *
 * 初始值跟着 `?view=mistakes` 走 —— 工作台的「待攻克错题」卡片会带这个参数跳过来，
 * 落地直接就是错题本，不用用户再点一次「错题本与薄弱点重练」。
 * 非法值回落列表（和 JobListView 的 view 一个处理方式）。
 */
const activeView = ref<'interviews' | 'mistakes'>(
  route.query.view === 'mistakes' ? 'mistakes' : 'interviews',
)
const weakCountBadge = ref(0)

const loading = ref(false)
const rows = ref<InterviewVO[]>([])
const total = ref(0)
const query = reactive<{ page: number; pageSize: number; status?: InterviewStatus }>({
  page: 1,
  pageSize: 12,
})

const createVisible = ref(false)

const STATUS_TEXT: Record<InterviewStatus, string> = {
  CREATED: '未开始',
  IN_PROGRESS: '进行中',
  FINISHED: '已完成',
}

const STATUS_TONE: Record<InterviewStatus, 'neutral' | 'warning' | 'success'> = {
  CREATED: 'neutral',
  IN_PROGRESS: 'warning',
  FINISHED: 'success',
}

const TYPE_TEXT: Record<string, string> = {
  TECHNICAL: '技术面',
  BEHAVIORAL: '行为面',
  MIXED: '综合面',
}

const DIFF_TEXT: Record<string, string> = {
  EASY: '简单',
  MEDIUM: '中等',
  HARD: '困难',
}

function fail(e: unknown, fallback: string): void {
  ElMessage.error(e instanceof BizError ? e.message : fallback)
}

async function load(): Promise<void> {
  loading.value = true
  try {
    const data = await interviewApi.page({
      page: query.page,
      pageSize: query.pageSize,
      status: query.status,
    })
    rows.value = data.records
    total.value = data.total
  } catch (e) {
    fail(e, '加载失败')
  } finally {
    loading.value = false
  }
}

function onFilter(status?: InterviewStatus): void {
  query.status = status
  query.page = 1
  void load()
}

function openRoom(row: InterviewVO): void {
  void router.push({ name: 'interview-room', params: { id: row.id } })
}

/** 创建完直接进面试间 —— 用户下一步就是「生成题目」，没必要在列表上多停一步 */
function onCreated(id: string): void {
  void router.push({ name: 'interview-room', params: { id } })
}

async function onRemove(row: InterviewVO): Promise<void> {
  try {
    await ElMessageBox.confirm(`确定删除面试「${row.title}」？题目和报告会一起删掉。`, '删除确认', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    })
  } catch {
    return // 用户取消
  }

  try {
    await interviewApi.remove(row.id)
    ElMessage.success('已删除')
    if (rows.value.length === 1 && query.page > 1) query.page -= 1
    await load()
  } catch (e) {
    fail(e, '删除失败')
  }
}

/** 进行中的排前面 —— 没做完的才是用户要接着做的 */
const empty = computed(() => !loading.value && rows.value.length === 0)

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
  remove: (id) => interviewApi.remove(id),
  confirmMessage: (count) =>
    `确定批量删除选中的 ${count} 场面试记录？题目和报告会一并清理，此操作不可恢复。`,
  successMessage: (count) => `已成功删除 ${count} 场面试记录`,
  reload: load,
})

const FILTERS: { label: string; value?: InterviewStatus }[] = [
  { label: '全部', value: undefined },
  { label: '未开始', value: 'CREATED' },
  { label: '进行中', value: 'IN_PROGRESS' },
  { label: '已完成', value: 'FINISHED' },
]

async function loadMistakeBadge(): Promise<void> {
  try {
    const s = await interviewApi.mistakeStats()
    weakCountBadge.value = s.weakCount
  } catch {
    // 忽略统计角标错误
  }
}

function onMistakeStatsLoaded(s: InterviewMistakeStatsVO): void {
  weakCountBadge.value = s.weakCount
}

onMounted(() => {
  void load()
  void loadMistakeBadge()
})

/** 切视图时写进 query —— 刷新后还在错题本，链接也能分享 */
watch(activeView, (view) => {
  void router.replace({ query: { ...route.query, view } })
})
</script>

<template>
  <ListPage
    v-model:page="query.page"
    v-model:page-size="query.pageSize"
    title="模拟面试与错题特训"
    subtitle="按简历和目标岗位出题，面试后自动复盘"
    :total="total"
    :pager="activeView === 'interviews'"
    @change="() => load()"
  >
    <template #actions>
        <el-button
          :type="activeView === 'mistakes' ? 'warning' : 'default'"
          :icon="Notebook"
          @click="activeView = activeView === 'mistakes' ? 'interviews' : 'mistakes'"
        >
          {{ activeView === 'mistakes' ? '返回面试列表' : '错题本与薄弱点重练' }}
          <span v-if="weakCountBadge > 0 && activeView !== 'mistakes'" class="weak-pill">
            {{ weakCountBadge }}
          </span>
        </el-button>
        <el-button
          v-if="activeView === 'interviews'"
          :type="batchMode ? 'primary' : 'default'"
          @click="toggleBatchMode"
        >
          {{ batchMode ? '退出批量' : '批量管理' }}
        </el-button>
        <el-button type="primary" :icon="Plus" @click="createVisible = true">新建面试</el-button>
    </template>

    <InterviewMistakeBook v-if="activeView === 'mistakes'" @stats-loaded="onMistakeStatsLoaded" />

    <template v-else>
      <div class="mf-tabs">
        <button
          v-for="f in FILTERS"
          :key="f.label"
          type="button"
          class="mf-tabs__item"
          :class="{ 'mf-tabs__item--on': query.status === f.value }"
          @click="onFilter(f.value)"
        >
          {{ f.label }}
        </button>
      </div>

      <ListBatchBar
        v-if="batchMode"
        :selected-count="selectedIds.length"
        :total-count="rows.length"
        unit="场面试"
        :deleting="batchDeleting"
        @select-all="selectAll"
        @clear="clearSelection"
        @remove="onBatchDelete"
      />

      <ListSection v-if="!empty" title="面试记录" :count="total" unit="场" :loading="loading">
          <article
            v-for="(it, idx) in rows"
            :key="it.id"
            v-reveal="{ delay: (idx % 3) * 55, duration: 500 }"
            class="mf-row"
            :class="{
              'mf-row--selected': selectedIds.includes(it.id),
              'mf-row--selectable': batchMode,
            }"
            @click="batchMode ? toggleSelect(it.id) : undefined"
          >
            <el-checkbox
              v-if="batchMode"
              class="mf-row__select"
              :model-value="selectedIds.includes(it.id)"
              @click.stop
              @change="(val: unknown) => onCardCheck(it.id, val)"
            />
            <el-icon class="mf-row__icon mf-row__icon--ai"><Microphone /></el-icon>
            <div class="mf-row__main">
              <div class="mf-row__title">
                <button type="button" class="mf-row__name" @click="openRoom(it)">
                  {{ it.title }}
                </button>
                <span class="mf-tag" :class="`mf-tag--${STATUS_TONE[it.status]}`">
                  {{ STATUS_TEXT[it.status] ?? it.status }}
                </span>
              </div>
              <span class="mf-row__meta">
                {{ TYPE_TEXT[it.interviewType] ?? it.interviewType }} ·
                {{ DIFF_TEXT[it.difficulty] ?? it.difficulty }}
                <template v-if="it.questionCount"> · {{ it.questionCount }} 道题</template>
                · {{ formatDateTime(it.createdAt) }}
              </span>

              <!-- 进度条：进行中的面试最需要知道「还剩几题」 -->
              <div v-if="it.status === 'IN_PROGRESS' && it.questionCount" class="progress">
                <div class="progress__bar">
                  <div
                    class="progress__fill"
                    :style="{ width: ((it.answeredCount ?? 0) / it.questionCount) * 100 + '%' }"
                  />
                </div>
                <span class="progress__text"
                  >{{ it.answeredCount ?? 0 }} / {{ it.questionCount }}</span
                >
              </div>

              <!--
              ⚠️ 这里是「答题均分」（interview_question.score 的算术平均），
                 不是报告里的「综合得分」（技术 40 / 问题解决 20 / 沟通 20 / 工程 10 / 岗位 10）。
            -->
              <el-tooltip
                v-if="it.averageScore !== null"
                content="每道题得分的平均。报告里的综合分是从五个方面综合算的，两者不是一回事。"
                placement="top"
              >
                <span class="mf-row__score">答题均分 {{ it.averageScore }}</span>
              </el-tooltip>
            </div>

            <div class="mf-row__actions">
              <el-button size="small" link type="primary" :icon="Right" @click="openRoom(it)">
                {{
                  it.status === 'FINISHED'
                    ? '看报告'
                    : it.status === 'IN_PROGRESS'
                      ? '继续作答'
                      : '开始'
                }}
              </el-button>
              <el-button size="small" link type="danger" :icon="Delete" @click="onRemove(it)">
                删除
              </el-button>
            </div>
          </article>
      </ListSection>

      <el-empty v-if="empty" class="mf-empty mf-empty--purple" description="还没有面试">
        <el-button type="primary" :icon="Plus" @click="createVisible = true">新建面试</el-button>
      </el-empty>
    </template>

    <InterviewCreateDialog v-model="createVisible" @created="onCreated" />
  </ListPage>
</template>

<style scoped>
/* ---------- 得分 ---------- */
.mf-row__score {
  font-size: var(--mf-font-xs);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-primary-text);
}

/* ---------- 进度 ---------- */
.progress {
  display: flex;
  gap: var(--mf-space-3);
  align-items: center;
}

.progress__bar {
  flex: 1;
  height: 6px;
  overflow: hidden;
  background-color: var(--mf-bg-subtle);
  border-radius: var(--mf-radius-pill);
}

.progress__fill {
  height: 100%;
  background-color: var(--mf-primary);
  border-radius: var(--mf-radius-pill);
  transition: width var(--mf-duration-normal) var(--mf-ease-out);
}

.progress__text {
  flex: none;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.weak-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  margin-left: 6px;
  padding: 0 6px;
  font-size: 11px;
  font-weight: 600;
  color: var(--mf-warning-text);
  background-color: var(--mf-warning-subtle);
  border-radius: 999px;
}
</style>
