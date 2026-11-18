<script setup lang="ts">
import { Connection, Delete, Plus } from '@element-plus/icons-vue'
import { computed, ref, watch } from 'vue'

import {
  BizError,
  type McpDiscoveredToolVO,
  type McpImportToolItemDTO,
} from '@mindforge/shared'

import { agentApi } from '@/api/agent'

const props = defineProps<{
  modelValue: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [v: boolean]
  imported: []
}>()

interface HeaderPair {
  key: string
  value: string
}

interface SelectableTool {
  checked: boolean
  remoteName: string
  displayName: string
  description: string
  parametersSchema: string
}

const serverUrl = ref('')
const codePrefix = ref('')
const timeoutSeconds = ref(15)
const headerPairs = ref<HeaderPair[]>([])

const discovering = ref(false)
const importing = ref(false)
const discovered = ref<SelectableTool[]>([])
const hasDiscovered = ref(false)

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      serverUrl.value = ''
      codePrefix.value = ''
      timeoutSeconds.value = 15
      headerPairs.value = []
      discovered.value = []
      hasDiscovered.value = false
    }
  },
)

const selectedCount = computed(() => discovered.value.filter((t) => t.checked).length)

function addHeaderPair(): void {
  headerPairs.value.push({ key: '', value: '' })
}

function removeHeaderPair(idx: number): void {
  headerPairs.value.splice(idx, 1)
}

function buildHeaders(): Record<string, string> | undefined {
  const map: Record<string, string> = {}
  for (const p of headerPairs.value) {
    const k = p.key.trim()
    const v = p.value.trim()
    if (k && v) map[k] = v
  }
  return Object.keys(map).length ? map : undefined
}

async function onDiscover(): Promise<void> {
  const url = serverUrl.value.trim()
  if (!/^https?:\/\/.+/i.test(url)) {
    ElMessage.warning('请输入合法的 MCP Server 地址（http:// 或 https://）')
    return
  }

  discovering.value = true
  try {
    const res = await agentApi.discoverMcp({
      serverUrl: url,
      authHeaders: buildHeaders(),
      timeoutSeconds: timeoutSeconds.value,
    })
    hasDiscovered.value = true
    discovered.value = (res.tools ?? []).map((t: McpDiscoveredToolVO) => ({
      checked: true,
      remoteName: t.name,
      displayName: t.name,
      description: t.description || `调用外部 MCP 工具 ${t.name}`,
      parametersSchema: t.inputSchema
        ? JSON.stringify(t.inputSchema)
        : '{"type":"object","properties":{}}',
    }))
    if (!discovered.value.length) {
      ElMessage.info('连接成功，但该 MCP Server 暂未暴露可用工具')
    } else {
      ElMessage.success(`成功探测到 ${discovered.value.length} 个 MCP 工具`)
    }
  } catch (e) {
    ElMessage.error(e instanceof BizError ? e.message : '探测 MCP Server 失败')
  } finally {
    discovering.value = false
  }
}

function toggleAll(checked: boolean): void {
  for (const item of discovered.value) {
    item.checked = checked
  }
}

async function onImport(): Promise<void> {
  const picked = discovered.value.filter((t) => t.checked)
  if (!picked.length) {
    ElMessage.warning('请至少勾选一个要导入的工具')
    return
  }

  const tools: McpImportToolItemDTO[] = picked.map((t) => ({
    remoteName: t.remoteName,
    displayName: t.displayName.trim() || t.remoteName,
    description: t.description.trim() || `调用外部 MCP 工具 ${t.remoteName}`,
    parametersSchema: t.parametersSchema,
  }))

  importing.value = true
  try {
    const created = await agentApi.importMcp({
      serverUrl: serverUrl.value.trim(),
      authHeaders: buildHeaders(),
      codePrefix: codePrefix.value.trim() || undefined,
      timeoutSeconds: timeoutSeconds.value,
      tools,
    })
    ElMessage.success(`已导入 ${created.length} 个 MCP 工具并热刷新生效`)
    emit('update:modelValue', false)
    emit('imported')
  } catch (e) {
    ElMessage.error(e instanceof BizError ? e.message : '导入失败')
  } finally {
    importing.value = false
  }
}
</script>

<template>
  <el-dialog
    :model-value="modelValue"
    title="探测并导入 MCP Server 工具"
    width="min(780px, 94vw)"
    append-to-body
    :close-on-click-modal="false"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <el-alert
      type="info"
      :closable="false"
      show-icon
      class="mcp-alert"
      title="支持 Streamable HTTP（JSON-RPC 2.0）协议的外部 MCP Server。系统内置 SSRF 校验，自动拦截内网与回环地址。"
    />

    <div class="mcp-form">
      <div class="mcp-row">
        <div class="mcp-field mcp-field--url">
          <label class="mcp-label">MCP Server 地址</label>
          <el-input
            v-model="serverUrl"
            placeholder="https://mcp.example.com/mcp"
            clearable
          />
        </div>
        <div class="mcp-field">
          <label class="mcp-label">超时（秒）</label>
          <el-input-number v-model="timeoutSeconds" :min="1" :max="60" />
        </div>
      </div>

      <div class="mcp-headers">
        <div class="mcp-headers__head">
          <span class="mcp-label">可选鉴权请求头（导入时自动加密存储）</span>
          <el-button size="small" link type="primary" :icon="Plus" @click="addHeaderPair">
            添加请求头
          </el-button>
        </div>
        <div v-for="(p, idx) in headerPairs" :key="idx" class="mcp-header-pair">
          <el-input v-model="p.key" size="small" placeholder="Authorization" />
          <el-input
            v-model="p.value"
            size="small"
            type="password"
            show-password
            placeholder="Bearer xxx"
          />
          <el-button link type="danger" :icon="Delete" @click="removeHeaderPair(idx)" />
        </div>
      </div>

      <div class="mcp-probe-bar">
        <el-button
          type="primary"
          :icon="Connection"
          :loading="discovering"
          @click="onDiscover"
        >
          连接并探测工具（tools/list）
        </el-button>
        <div v-if="discovered.length" class="mcp-prefix">
          <span class="mcp-label">编码前缀（可选）</span>
          <el-input
            v-model="codePrefix"
            size="small"
            placeholder="如 mcp_gh_"
            maxlength="24"
            style="width: 150px"
          />
        </div>
      </div>
    </div>

    <div v-if="hasDiscovered" class="mcp-result">
      <div v-if="discovered.length" class="mcp-result__head">
        <span>探测到 {{ discovered.length }} 个工具，已勾选 {{ selectedCount }} 个</span>
        <div class="mcp-result__ops">
          <el-button link size="small" type="primary" @click="toggleAll(true)">全选</el-button>
          <el-button link size="small" @click="toggleAll(false)">全不选</el-button>
        </div>
      </div>

      <div v-if="discovered.length" class="mcp-list">
        <div v-for="item in discovered" :key="item.remoteName" class="mcp-item">
          <el-checkbox v-model="item.checked" class="mcp-item__check" />
          <div class="mcp-item__body">
            <div class="mcp-item__top">
              <code class="mcp-code">{{ item.remoteName }}</code>
              <el-input
                v-model="item.displayName"
                size="small"
                placeholder="展示名称"
                class="mcp-item__name"
              />
            </div>
            <el-input
              v-model="item.description"
              size="small"
              type="textarea"
              :rows="2"
              placeholder="工具描述（大模型据此调用）"
            />
          </div>
        </div>
      </div>

      <el-empty v-else :image-size="56" description="该 MCP Server 未返回任何工具" />
    </div>

    <template #footer>
      <el-button @click="emit('update:modelValue', false)">取消</el-button>
      <el-button
        type="primary"
        :disabled="selectedCount === 0"
        :loading="importing"
        @click="onImport"
      >
        一键导入（{{ selectedCount }}）
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.mcp-alert {
  margin-bottom: var(--mf-space-4);
}

.mcp-form {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-3);
}

.mcp-row {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: var(--mf-space-3);
}

@media (width <= 640px) {
  .mcp-row {
    grid-template-columns: 1fr;
  }
}

.mcp-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.mcp-label {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
}

.mcp-headers {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-2);
  padding: var(--mf-space-3);
  background-color: var(--mf-bg-subtle);
  border: 1px solid var(--mf-border-subtle);
  border-radius: var(--mf-radius-md);
}

.mcp-headers__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.mcp-header-pair {
  display: grid;
  grid-template-columns: 1fr 1.4fr auto;
  gap: var(--mf-space-2);
  align-items: center;
}

.mcp-probe-bar {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-3);
  align-items: center;
  justify-content: space-between;
}

.mcp-prefix {
  display: flex;
  gap: var(--mf-space-2);
  align-items: center;
}

.mcp-result {
  margin-top: var(--mf-space-4);
  padding-top: var(--mf-space-4);
  border-top: 1px solid var(--mf-border-subtle);
}

.mcp-result__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--mf-space-3);
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
}

.mcp-result__ops {
  display: flex;
  gap: var(--mf-space-2);
}

.mcp-list {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-3);
  max-height: 320px;
  overflow-y: auto;
  padding-right: 4px;
}

.mcp-item {
  display: flex;
  gap: var(--mf-space-3);
  align-items: flex-start;
  padding: var(--mf-space-3);
  background-color: var(--mf-bg-subtle);
  border: 1px solid var(--mf-border-subtle);
  border-radius: var(--mf-radius-md);
}

.mcp-item__check {
  margin-top: 4px;
}

.mcp-item__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--mf-space-2);
  min-width: 0;
}

.mcp-item__top {
  display: flex;
  gap: var(--mf-space-2);
  align-items: center;
}

.mcp-code {
  padding: 2px 8px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: var(--mf-font-xs);
  color: var(--mf-primary-text);
  background-color: var(--mf-primary-subtle);
  border-radius: var(--mf-radius-sm);
  white-space: nowrap;
}

.mcp-item__name {
  flex: 1;
}
</style>
