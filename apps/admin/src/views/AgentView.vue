<script setup lang="ts">
import {
  Connection,
  Plus,
  Refresh,
  VideoPlay,
} from '@element-plus/icons-vue'
import { computed, onMounted, ref } from 'vue'

import {
  BizError,
  type AgentRuntimeStatusVO,
  type AgentSkillVO,
  type AgentToolType,
  type AgentToolVO,
} from '@mindforge/shared'

import { agentApi } from '@/api/agent'
import AgentMcpImportDialog from '@/features/agent/components/AgentMcpImportDialog.vue'
import AgentSkillFormDialog from '@/features/agent/components/AgentSkillFormDialog.vue'
import AgentToolFormDialog from '@/features/agent/components/AgentToolFormDialog.vue'
import AgentToolTestDialog from '@/features/agent/components/AgentToolTestDialog.vue'
import StatusTag, { type StatusTone } from '@/components/StatusTag.vue'
import { formatDateTime } from '@/utils/format'

const activeTab = ref<'tools' | 'skills'>('tools')

// ---------- 工具列表 ----------
const toolsLoading = ref(false)
const tools = ref<AgentToolVO[]>([])
const toolTypeFilter = ref<AgentToolType | 'ALL'>('ALL')
const toolStatusFilter = ref<'ALL' | 1 | 0>('ALL')
const togglingToolId = ref<string | null>(null)

// 弹窗状态
const toolFormVisible = ref(false)
const editingTool = ref<AgentToolVO | null>(null)
const mcpDialogVisible = ref(false)
const testDialogVisible = ref(false)
const testingTool = ref<AgentToolVO | null>(null)

// ---------- 技能列表 ----------
const skillsLoading = ref(false)
const skills = ref<AgentSkillVO[]>([])
const togglingSkillId = ref<string | null>(null)
const skillFormVisible = ref(false)
const editingSkill = ref<AgentSkillVO | null>(null)

// ---------- AI 引擎运行态同步快照 ----------
const runtimeLoading = ref(false)
const runtimeRefreshing = ref(false)
const runtimeStatus = ref<AgentRuntimeStatusVO | null>(null)
const runtimeError = ref<string | null>(null)

const runtimeHasDrift = computed(() => {
  if (!runtimeStatus.value || toolsLoading.value || skillsLoading.value) return false
  return (
    runtimeStatus.value.source !== 'java' ||
    runtimeStatus.value.toolCount !== toolStats.value.enabled ||
    runtimeStatus.value.skillCount !== skillStats.value.enabled
  )
})

function fail(e: unknown, fallback: string): void {
  ElMessage.error(e instanceof BizError ? e.message : fallback)
}

function asTool(row: unknown): AgentToolVO {
  return row as AgentToolVO
}

function asSkill(row: unknown): AgentSkillVO {
  return row as AgentSkillVO
}

const TOOL_TYPE_META: Record<AgentToolType, { label: string; tone: StatusTone }> = {
  BUILTIN: { label: '系统内置', tone: 'info' },
  HTTP_API: { label: '自定义 HTTP', tone: 'success' },
  MCP_HTTP: { label: 'MCP 外部工具', tone: 'warning' },
}

const filteredTools = computed(() =>
  tools.value.filter((t) => {
    if (toolTypeFilter.value !== 'ALL' && t.toolType !== toolTypeFilter.value) return false
    if (toolStatusFilter.value !== 'ALL' && t.status !== toolStatusFilter.value) return false
    return true
  }),
)

const toolStats = computed(() => {
  const enabled = tools.value.filter((t) => t.status === 1).length
  const builtin = tools.value.filter((t) => t.toolType === 'BUILTIN').length
  const custom = tools.value.filter((t) => t.toolType === 'HTTP_API').length
  const mcp = tools.value.filter((t) => t.toolType === 'MCP_HTTP').length
  return { total: tools.value.length, enabled, builtin, custom, mcp }
})

const skillStats = computed(() => ({
  total: skills.value.length,
  enabled: skills.value.filter((s) => s.status === 1).length,
}))

async function loadTools(): Promise<void> {
  toolsLoading.value = true
  try {
    tools.value = await agentApi.listTools()
  } catch (e) {
    fail(e, '加载 Agent 工具列表失败')
  } finally {
    toolsLoading.value = false
  }
}

async function loadSkills(): Promise<void> {
  skillsLoading.value = true
  try {
    skills.value = await agentApi.listSkills()
  } catch (e) {
    fail(e, '加载领域技能库失败')
  } finally {
    skillsLoading.value = false
  }
}

async function loadRuntimeStatus(): Promise<void> {
  runtimeLoading.value = true
  try {
    runtimeStatus.value = await agentApi.status()
    runtimeError.value = null
  } catch (e) {
    runtimeStatus.value = null
    runtimeError.value = e instanceof BizError ? e.message : '无法连接 AI 引擎获取运行态快照'
  } finally {
    runtimeLoading.value = false
  }
}

async function onSyncRuntime(): Promise<void> {
  runtimeRefreshing.value = true
  try {
    const snap = await agentApi.refreshRuntime()
    runtimeStatus.value = snap
    runtimeError.value = null
    ElMessage.success(`已同步到 AI 引擎：${snap.toolCount} 个工具 / ${snap.skillCount} 项技能生效`)
  } catch (e) {
    const msg = e instanceof BizError ? e.message : '同步到 AI 引擎失败，请确认 Python 服务正常运行'
    runtimeError.value = msg
    ElMessage.error(msg)
  } finally {
    runtimeRefreshing.value = false
  }
}

function reloadAll(): void {
  void loadTools()
  void loadSkills()
  void loadRuntimeStatus()
}

async function onToolsChanged(): Promise<void> {
  await loadTools()
  void loadRuntimeStatus()
}

async function onSkillsChanged(): Promise<void> {
  await loadSkills()
  void loadRuntimeStatus()
}

// ---------- 工具操作 ----------
function onCreateTool(): void {
  editingTool.value = null
  toolFormVisible.value = true
}

function onEditTool(row: AgentToolVO): void {
  editingTool.value = row
  toolFormVisible.value = true
}

function onTestTool(row: AgentToolVO): void {
  testingTool.value = row
  testDialogVisible.value = true
}

async function onToggleToolStatus(row: AgentToolVO, nextStatus: number): Promise<void> {
  togglingToolId.value = row.id
  try {
    const updated = await agentApi.updateTool(row.id, { status: nextStatus })
    row.status = updated.status
    row.updatedAt = updated.updatedAt
    ElMessage.success(nextStatus === 1 ? `已启用「${row.name}」` : `已停用「${row.name}」`)
    void loadRuntimeStatus()
  } catch (e) {
    fail(e, '状态更新失败')
  } finally {
    togglingToolId.value = null
  }
}

async function onDeleteTool(row: AgentToolVO): Promise<void> {
  const ok = await ElMessageBox.confirm(
    `删除工具「${row.name}（${row.code}）」后，求职助手 Agent 将无法再调用它。确定删除吗？`,
    '删除工具',
    { type: 'warning', confirmButtonText: '删除' },
  ).catch(() => false)
  if (!ok) return

  try {
    await agentApi.deleteTool(row.id)
    ElMessage.success('已删除并热刷新生效')
    await onToolsChanged()
  } catch (e) {
    fail(e, '删除工具失败')
  }
}

// ---------- 技能操作 ----------
function onCreateSkill(): void {
  editingSkill.value = null
  skillFormVisible.value = true
}

function onEditSkill(row: AgentSkillVO): void {
  editingSkill.value = row
  skillFormVisible.value = true
}

async function onToggleSkillStatus(row: AgentSkillVO, nextStatus: number): Promise<void> {
  togglingSkillId.value = row.id
  try {
    const updated = await agentApi.updateSkill(row.id, { status: nextStatus })
    row.status = updated.status
    row.updatedAt = updated.updatedAt
    ElMessage.success(nextStatus === 1 ? `已启用技能「${row.name}」` : `已停用技能「${row.name}」`)
    void loadRuntimeStatus()
  } catch (e) {
    fail(e, '状态更新失败')
  } finally {
    togglingSkillId.value = null
  }
}

async function onDeleteSkill(row: AgentSkillVO): Promise<void> {
  const ok = await ElMessageBox.confirm(
    `确定删除自定义领域技能「${row.name}（${row.code}）」吗？`,
    '删除技能',
    { type: 'warning', confirmButtonText: '删除' },
  ).catch(() => false)
  if (!ok) return

  try {
    await agentApi.deleteSkill(row.id)
    ElMessage.success('已删除并热刷新生效')
    await onSkillsChanged()
  } catch (e) {
    fail(e, '删除技能失败')
  }
}

function splitTools(raw: string | null): string[] {
  if (!raw) return []
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

onMounted(reloadAll)
</script>

<template>
  <div class="agent-page">
    <!-- AI 引擎运行态异常告警（不阻塞下方 MySQL 列表维护） -->
    <el-alert
      v-if="runtimeError"
      type="error"
      :closable="false"
      show-icon
      class="runtime-alert"
      title="读不到 AI 引擎当前的 Agent 内存运行态"
    >
      {{ runtimeError }}（仍可维护下方数据库配置，AI 引擎恢复后点击「立即同步」即可生效）
    </el-alert>
    <el-alert
      v-else-if="runtimeStatus?.lastError"
      type="warning"
      :closable="false"
      show-icon
      class="runtime-alert"
      title="AI 引擎上次拉取 Agent 配置失败"
    >
      {{ runtimeStatus.lastError }} —— 当前可能仍在沿用旧缓存，可点击下方「立即同步到 AI 引擎」重试。
    </el-alert>

    <!-- AI 引擎内存运行态同步条 -->
    <div class="runtime-strip">
      <div class="runtime-strip__left">
        <span
          class="runtime-dot"
          :class="{
            'runtime-dot--ok': !runtimeError && runtimeStatus?.source === 'java' && !runtimeHasDrift,
            'runtime-dot--warn': !runtimeError && (runtimeStatus?.source !== 'java' || runtimeHasDrift),
            'runtime-dot--err': !!runtimeError,
          }"
        />
        <span class="runtime-strip__label">AI 引擎内存生效</span>
        <template v-if="runtimeStatus">
          <strong class="runtime-strip__count">
            {{ runtimeStatus.toolCount }} 个工具 · {{ runtimeStatus.skillCount }} 项技能
          </strong>
          <StatusTag :tone="runtimeStatus.source === 'java' ? 'success' : 'warning'">
            {{ runtimeStatus.source === 'java' ? '管理端配置' : '内置兜底' }}
          </StatusTag>
          <StatusTag v-if="runtimeHasDrift" tone="warning">
            有待同步变更
          </StatusTag>
          <span class="runtime-strip__time">
            上次同步 {{ runtimeStatus.refreshedAt ? formatDateTime(runtimeStatus.refreshedAt) : '尚未同步' }}
          </span>
        </template>
        <span v-else-if="runtimeLoading" class="runtime-strip__time">正在读取 AI 引擎状态…</span>
        <span v-else class="runtime-strip__time">暂未获取到运行态快照</span>
      </div>

      <div class="runtime-strip__actions">
        <el-button
          size="small"
          type="primary"
          plain
          :icon="Refresh"
          :loading="runtimeRefreshing"
          @click="onSyncRuntime"
        >
          立即同步到 AI 引擎
        </el-button>
      </div>
    </div>

    <!-- 顶部说明与统计 -->
    <div class="agent-bar">
      <div class="agent-bar__info">
        <span class="agent-bar__hint">
          统一管理求职助手 Agent 可调度的内置工具、外部 HTTP 接口、MCP Server 工具与渐进式领域技能（Skills）。变更提交后自动推送热刷新，也可随时手动触发同步。
        </span>
        <div class="agent-bar__stats">
          <span class="stat-pill">工具 {{ toolStats.enabled }}/{{ toolStats.total }} 启用</span>
          <span class="stat-pill">内置 {{ toolStats.builtin }}</span>
          <span class="stat-pill">HTTP {{ toolStats.custom }}</span>
          <span class="stat-pill">MCP {{ toolStats.mcp }}</span>
          <span class="stat-pill">技能 {{ skillStats.enabled }}/{{ skillStats.total }} 启用</span>
        </div>
      </div>
      <el-button
        link
        :icon="Refresh"
        :loading="toolsLoading || skillsLoading || runtimeLoading"
        @click="reloadAll"
      >
        刷新列表
      </el-button>
    </div>

    <el-card shadow="never" class="agent-card">
      <el-tabs v-model="activeTab">
        <!-- ==================== Tab 1: Agent 工具箱 ==================== -->
        <el-tab-pane label="Agent 工具箱" name="tools">
          <div class="toolbar">
            <div class="toolbar__filters">
              <el-radio-group v-model="toolTypeFilter" size="small">
                <el-radio-button value="ALL">全部 ({{ toolStats.total }})</el-radio-button>
                <el-radio-button value="BUILTIN">系统内置 ({{ toolStats.builtin }})</el-radio-button>
                <el-radio-button value="HTTP_API">自定义 HTTP ({{ toolStats.custom }})</el-radio-button>
                <el-radio-button value="MCP_HTTP">MCP 工具 ({{ toolStats.mcp }})</el-radio-button>
              </el-radio-group>

              <el-select
                v-model="toolStatusFilter"
                size="small"
                style="width: 110px"
              >
                <el-option label="全部状态" value="ALL" />
                <el-option label="仅启用" :value="1" />
                <el-option label="仅停用" :value="0" />
              </el-select>
            </div>

            <div class="toolbar__actions">
              <el-button :icon="Connection" @click="mcpDialogVisible = true">
                导入 MCP Server
              </el-button>
              <el-button type="primary" :icon="Plus" @click="onCreateTool">
                新增自定义工具
              </el-button>
            </div>
          </div>

          <el-table v-loading="toolsLoading" :data="filteredTools" border stripe class="agent-table">
            <el-table-column label="工具名称 / 编码" min-width="200">
              <template #default="{ row }">
                <div class="cell-title">
                  <span class="cell-name">{{ asTool(row).name }}</span>
                  <code class="cell-code">{{ asTool(row).code }}</code>
                </div>
              </template>
            </el-table-column>

            <el-table-column label="类型" width="120" align="center">
              <template #default="{ row }">
                <StatusTag :tone="TOOL_TYPE_META[asTool(row).toolType]?.tone ?? 'neutral'">
                  {{ TOOL_TYPE_META[asTool(row).toolType]?.label ?? asTool(row).toolType }}
                </StatusTag>
              </template>
            </el-table-column>

            <el-table-column label="功能描述（大模型可见）" min-width="240">
              <template #default="{ row }">
                <p class="cell-desc">{{ asTool(row).description }}</p>
              </template>
            </el-table-column>

            <el-table-column label="端点 / 鉴权" min-width="200">
              <template #default="{ row }">
                <div v-if="asTool(row).toolType === 'BUILTIN'" class="cell-muted">
                  系统内置处理器（用户数据隔离）
                </div>
                <div v-else class="cell-endpoint">
                  <div class="cell-url" :title="asTool(row).httpUrl ?? ''">
                    <span v-if="asTool(row).toolType === 'HTTP_API'" class="method-badge">
                      {{ asTool(row).httpMethod || 'POST' }}
                    </span>
                    <span v-else class="method-badge method-badge--mcp">MCP</span>
                    <span>{{ asTool(row).httpUrl }}</span>
                  </div>
                  <span v-if="asTool(row).hasAuthHeaders" class="cell-hint">
                    鉴权头：{{ asTool(row).authHeadersHint || '已加密配置' }}
                  </span>
                </div>
              </template>
            </el-table-column>

            <el-table-column label="超时" width="76" align="center">
              <template #default="{ row }">
                <span class="cell-mono">{{ asTool(row).timeoutSeconds }}s</span>
              </template>
            </el-table-column>

            <el-table-column label="启用" width="80" align="center">
              <template #default="{ row }">
                <el-switch
                  :model-value="asTool(row).status"
                  :active-value="1"
                  :inactive-value="0"
                  :loading="togglingToolId === asTool(row).id"
                  @change="(val) => onToggleToolStatus(asTool(row), Number(val))"
                />
              </template>
            </el-table-column>

            <el-table-column label="更新时间" width="145">
              <template #default="{ row }">
                {{ formatDateTime(asTool(row).updatedAt) }}
              </template>
            </el-table-column>

            <el-table-column label="操作" width="170" fixed="right">
              <template #default="{ row }">
                <span class="actions">
                  <el-button link type="success" :icon="VideoPlay" @click="onTestTool(asTool(row))">
                    试运行
                  </el-button>
                  <el-button link type="primary" @click="onEditTool(asTool(row))">编辑</el-button>
                  <el-button
                    v-if="asTool(row).toolType !== 'BUILTIN'"
                    link
                    type="danger"
                    @click="onDeleteTool(asTool(row))"
                  >
                    删除
                  </el-button>
                </span>
              </template>
            </el-table-column>

            <template #empty>当前筛选条件下没有工具</template>
          </el-table>
        </el-tab-pane>

        <!-- ==================== Tab 2: 领域技能库（Skills） ==================== -->
        <el-tab-pane label="领域技能库（Skills）" name="skills">
          <div class="toolbar">
            <span class="toolbar__desc">
              采用渐进式披露机制：常驻提示词仅注入技能摘要；任务匹配时由 Agent 自主触发 <code>load_skill</code> 按需加载完整 SOP 手册。
            </span>
            <el-button type="primary" :icon="Plus" @click="onCreateSkill">
              新增领域技能
            </el-button>
          </div>

          <el-table v-loading="skillsLoading" :data="skills" border stripe class="agent-table">
            <el-table-column label="技能名称 / 编码" min-width="200">
              <template #default="{ row }">
                <div class="cell-title">
                  <span class="cell-name">
                    {{ asSkill(row).name }}
                    <StatusTag v-if="asSkill(row).isBuiltin" tone="info">内置</StatusTag>
                  </span>
                  <code class="cell-code">{{ asSkill(row).code }}</code>
                </div>
              </template>
            </el-table-column>

            <el-table-column label="触发场景摘要（常驻索引）" min-width="260">
              <template #default="{ row }">
                <p class="cell-desc">{{ asSkill(row).description }}</p>
              </template>
            </el-table-column>

            <el-table-column label="建议搭配工具" min-width="200">
              <template #default="{ row }">
                <div v-if="splitTools(asSkill(row).recommendedTools).length" class="tool-tags">
                  <code
                    v-for="t in splitTools(asSkill(row).recommendedTools)"
                    :key="t"
                    class="tool-tag"
                  >
                    {{ t }}
                  </code>
                </div>
                <span v-else class="cell-muted">不限</span>
              </template>
            </el-table-column>

            <el-table-column label="SOP 长度" width="95" align="center">
              <template #default="{ row }">
                <span class="cell-mono">{{ asSkill(row).instructionMarkdown.length }} 字</span>
              </template>
            </el-table-column>

            <el-table-column label="启用" width="80" align="center">
              <template #default="{ row }">
                <el-switch
                  :model-value="asSkill(row).status"
                  :active-value="1"
                  :inactive-value="0"
                  :loading="togglingSkillId === asSkill(row).id"
                  @change="(val) => onToggleSkillStatus(asSkill(row), Number(val))"
                />
              </template>
            </el-table-column>

            <el-table-column label="更新时间" width="145">
              <template #default="{ row }">
                {{ formatDateTime(asSkill(row).updatedAt) }}
              </template>
            </el-table-column>

            <el-table-column label="操作" width="120" fixed="right">
              <template #default="{ row }">
                <span class="actions">
                  <el-button link type="primary" @click="onEditSkill(asSkill(row))">编辑</el-button>
                  <el-button
                    v-if="!asSkill(row).isBuiltin"
                    link
                    type="danger"
                    @click="onDeleteSkill(asSkill(row))"
                  >
                    删除
                  </el-button>
                </span>
              </template>
            </el-table-column>

            <template #empty>暂无领域技能</template>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <!-- 弹窗组件 -->
    <AgentToolFormDialog
      v-model="toolFormVisible"
      :tool="editingTool"
      @saved="onToolsChanged"
    />
    <AgentMcpImportDialog
      v-model="mcpDialogVisible"
      @imported="onToolsChanged"
    />
    <AgentToolTestDialog
      v-model="testDialogVisible"
      :tool="testingTool"
    />
    <AgentSkillFormDialog
      v-model="skillFormVisible"
      :skill="editingSkill"
      :available-tools="tools"
      @saved="onSkillsChanged"
    />
  </div>
</template>

<style scoped>
.runtime-alert {
  margin-bottom: var(--mf-space-3);
}

.runtime-strip {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-3);
  align-items: center;
  justify-content: space-between;
  padding: 10px var(--mf-space-5);
  margin-bottom: var(--mf-space-3);
  background-color: var(--mf-bg-surface);
  border: 1px solid var(--mf-border-subtle);
  border-radius: var(--mf-radius-lg);
}

.runtime-strip__left {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 10px;
  align-items: center;
  font-size: var(--mf-font-sm);
}

.runtime-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: var(--mf-text-tertiary);
}

.runtime-dot--ok {
  background-color: var(--mf-success-text, #22c55e);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--mf-success-text, #22c55e) 18%, transparent);
}

.runtime-dot--warn {
  background-color: var(--mf-warning-text, #f59e0b);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--mf-warning-text, #f59e0b) 18%, transparent);
}

.runtime-dot--err {
  background-color: var(--mf-danger-text, #ef4444);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--mf-danger-text, #ef4444) 18%, transparent);
}

.runtime-strip__label {
  color: var(--mf-text-secondary);
}

.runtime-strip__count {
  font-weight: var(--mf-weight-semibold);
  color: var(--mf-text-primary);
}

.runtime-strip__time {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.runtime-strip__actions {
  display: inline-flex;
  gap: var(--mf-space-2);
  align-items: center;
}

.agent-bar {
  display: flex;
  gap: var(--mf-space-4);
  align-items: flex-start;
  justify-content: space-between;
  padding: var(--mf-space-4) var(--mf-space-5);
  margin-bottom: var(--mf-space-4);
  background-color: var(--mf-bg-surface);
  border: 1px solid var(--mf-border-subtle);
  border-radius: var(--mf-radius-lg);
}

.agent-bar__info {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--mf-space-2);
}

.agent-bar__hint {
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
  line-height: 1.5;
}

.agent-bar__stats {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-2);
}

.stat-pill {
  padding: 2px 10px;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
  background-color: var(--mf-bg-subtle);
  border-radius: var(--mf-radius-pill);
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-3);
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--mf-space-4);
}

.toolbar__filters,
.toolbar__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-2);
  align-items: center;
}

.toolbar__desc {
  flex: 1;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.agent-table {
  width: 100%;
}

.cell-title {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.cell-name {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-primary);
}

.cell-code {
  align-self: flex-start;
  padding: 1px 6px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: var(--mf-font-xs);
  color: var(--mf-primary-text);
  background-color: var(--mf-primary-subtle);
  border-radius: var(--mf-radius-sm);
}

.cell-desc {
  margin: 0;
  font-size: var(--mf-font-xs);
  line-height: 1.5;
  color: var(--mf-text-secondary);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.cell-muted {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.cell-endpoint {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.cell-url {
  display: flex;
  gap: 6px;
  align-items: center;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.method-badge {
  flex: none;
  padding: 1px 5px;
  font-size: 11px;
  font-weight: 600;
  color: var(--mf-success-text);
  background-color: var(--mf-success-subtle);
  border-radius: 4px;
}

.method-badge--mcp {
  color: var(--mf-warning-text);
  background-color: var(--mf-warning-subtle);
}

.cell-hint {
  font-size: 11px;
  color: var(--mf-text-tertiary);
}

.cell-mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
}

.tool-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.tool-tag {
  padding: 1px 6px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px;
  color: var(--mf-text-secondary);
  background-color: var(--mf-bg-subtle);
  border-radius: 4px;
}

.actions {
  display: inline-flex;
  gap: var(--mf-space-2);
  align-items: center;
  white-space: nowrap;
}
</style>
