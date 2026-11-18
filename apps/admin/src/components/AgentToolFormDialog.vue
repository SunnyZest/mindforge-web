<script setup lang="ts">
import { Delete, Plus } from '@element-plus/icons-vue'
import type { FormInstance, FormRules } from 'element-plus'
import { computed, reactive, ref, watch } from 'vue'

import {
  BizError,
  type AgentToolCreateDTO,
  type AgentToolHttpMethod,
  type AgentToolUpdateDTO,
  type AgentToolVO,
} from '@mindforge/shared'

import { agentApi } from '@/api/agent'

const props = defineProps<{
  modelValue: boolean
  /** null 表示新增，非 null 表示编辑 */
  tool: AgentToolVO | null
}>()

const emit = defineEmits<{
  'update:modelValue': [v: boolean]
  saved: []
}>()

interface HeaderPair {
  key: string
  value: string
}

const DEFAULT_SCHEMA = JSON.stringify(
  {
    type: 'object',
    properties: {
      query: {
        type: 'string',
        description: '查询关键词',
      },
    },
    required: ['query'],
  },
  null,
  2,
)

const isEdit = computed(() => props.tool !== null)
const isBuiltin = computed(() => props.tool?.toolType === 'BUILTIN')

const formRef = ref<FormInstance>()
const saving = ref(false)
const headerPairs = ref<HeaderPair[]>([])
const clearExistingHeaders = ref(false)

const form = reactive({
  code: '',
  name: '',
  description: '',
  toolType: 'HTTP_API' as 'HTTP_API' | 'MCP_HTTP',
  httpUrl: '',
  httpMethod: 'POST' as AgentToolHttpMethod,
  mcpToolName: '',
  parametersSchema: DEFAULT_SCHEMA,
  timeoutSeconds: 15,
  status: 1,
  sortOrder: 100,
})

function resetFromProps(): void {
  clearExistingHeaders.value = false
  headerPairs.value = []

  if (props.tool) {
    form.code = props.tool.code
    form.name = props.tool.name
    form.description = props.tool.description
    form.toolType = props.tool.toolType === 'MCP_HTTP' ? 'MCP_HTTP' : 'HTTP_API'
    form.httpUrl = props.tool.httpUrl ?? ''
    form.httpMethod = (props.tool.httpMethod as AgentToolHttpMethod) || 'POST'
    form.mcpToolName = props.tool.mcpToolName ?? ''
    form.parametersSchema = prettyJson(props.tool.parametersSchema) || '{\n  "type": "object",\n  "properties": {}\n}'
    form.timeoutSeconds = props.tool.timeoutSeconds ?? 15
    form.status = props.tool.status ?? 1
    form.sortOrder = props.tool.sortOrder ?? 100
  } else {
    form.code = ''
    form.name = ''
    form.description = ''
    form.toolType = 'HTTP_API'
    form.httpUrl = ''
    form.httpMethod = 'POST'
    form.mcpToolName = ''
    form.parametersSchema = DEFAULT_SCHEMA
    form.timeoutSeconds = 15
    form.status = 1
    form.sortOrder = 100
  }
  formRef.value?.clearValidate()
}

function prettyJson(raw: string | null | undefined): string {
  if (!raw || !raw.trim()) return ''
  try {
    return JSON.stringify(JSON.parse(raw), null, 2)
  } catch {
    return raw
  }
}

watch(
  () => props.modelValue,
  (open) => {
    if (open) resetFromProps()
  },
)

const rules: FormRules = {
  code: [
    { required: true, message: '请填写工具编码', trigger: 'blur' },
    {
      pattern: /^[a-z][a-z0-9_]{1,63}$/,
      message: '须以小写字母开头，由 2~64 位小写字母、数字或下划线组成',
      trigger: 'blur',
    },
  ],
  name: [{ required: true, message: '请填写展示名称', trigger: 'blur' }],
  description: [{ required: true, message: '请填写给大模型看的功能描述', trigger: 'blur' }],
  httpUrl: [
    {
      validator: (_rule, value: string, callback) => {
        if (isBuiltin.value) return callback()
        const v = (value || '').trim()
        if (!v) return callback(new Error('请填写目标服务 URL'))
        if (!/^https?:\/\/.+/i.test(v)) {
          return callback(new Error('地址须以 http:// 或 https:// 开头'))
        }
        callback()
      },
      trigger: 'blur',
    },
  ],
  parametersSchema: [
    {
      validator: (_rule, value: string, callback) => {
        if (isBuiltin.value || !value || !value.trim()) return callback()
        try {
          const parsed = JSON.parse(value)
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            return callback(new Error('JSON Schema 必须是 JSON 对象'))
          }
          callback()
        } catch {
          callback(new Error('JSON 格式不正确，请检查引号或逗号'))
        }
      },
      trigger: 'blur',
    },
  ],
}

function addHeaderPair(): void {
  clearExistingHeaders.value = false
  headerPairs.value.push({ key: '', value: '' })
}

function removeHeaderPair(index: number): void {
  headerPairs.value.splice(index, 1)
}

function formatSchema(): void {
  try {
    const parsed = JSON.parse(form.parametersSchema || '{}')
    form.parametersSchema = JSON.stringify(parsed, null, 2)
    ElMessage.success('已格式化')
  } catch {
    ElMessage.warning('JSON 格式有误，无法格式化')
  }
}

function buildAuthHeadersPayload(): Record<string, string> | undefined {
  if (isBuiltin.value) return undefined
  if (isEdit.value && clearExistingHeaders.value) {
    return {}
  }
  const map: Record<string, string> = {}
  for (const pair of headerPairs.value) {
    const k = pair.key.trim()
    const v = pair.value.trim()
    if (k && v) map[k] = v
  }
  return Object.keys(map).length > 0 ? map : undefined
}

async function onSubmit(): Promise<void> {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  saving.value = true
  try {
    const authHeaders = buildAuthHeadersPayload()
    if (isEdit.value && props.tool) {
      const dto: AgentToolUpdateDTO = {
        name: form.name.trim(),
        description: form.description.trim(),
        timeoutSeconds: form.timeoutSeconds,
        status: form.status,
        sortOrder: form.sortOrder,
      }
      if (!isBuiltin.value) {
        dto.httpUrl = form.httpUrl.trim()
        dto.httpMethod = form.httpMethod
        dto.mcpToolName = form.toolType === 'MCP_HTTP' ? form.mcpToolName.trim() || undefined : undefined
        dto.parametersSchema = form.parametersSchema.trim() || undefined
        if (authHeaders !== undefined) {
          dto.authHeaders = authHeaders
        }
      }
      await agentApi.updateTool(props.tool.id, dto)
      ElMessage.success('工具配置已更新并热刷新生效')
    } else {
      const dto: AgentToolCreateDTO = {
        code: form.code.trim(),
        name: form.name.trim(),
        description: form.description.trim(),
        toolType: form.toolType,
        httpUrl: form.httpUrl.trim(),
        httpMethod: form.httpMethod,
        mcpToolName: form.toolType === 'MCP_HTTP' ? form.mcpToolName.trim() || undefined : undefined,
        parametersSchema: form.parametersSchema.trim() || undefined,
        authHeaders,
        timeoutSeconds: form.timeoutSeconds,
        status: form.status,
        sortOrder: form.sortOrder,
      }
      await agentApi.createTool(dto)
      ElMessage.success('工具已创建并热刷新生效')
    }
    emit('update:modelValue', false)
    emit('saved')
  } catch (e) {
    ElMessage.error(e instanceof BizError ? e.message : '保存失败')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <el-dialog
    :model-value="modelValue"
    :title="isEdit ? (isBuiltin ? '编辑内置工具' : '编辑自定义工具') : '新增自定义工具'"
    width="min(700px, 94vw)"
    append-to-body
    :close-on-click-modal="false"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <el-alert
      v-if="isBuiltin"
      type="info"
      :closable="false"
      show-icon
      class="dlg-alert"
      title="系统内置工具可修改名称、描述（供大模型理解何时调用）、超时、启停与排序；底层编码与契约受系统保护。"
    />

    <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
      <div class="grid-2">
        <el-form-item label="工具编码（OpenAI Function 名）" prop="code">
          <el-input
            v-model="form.code"
            :disabled="isEdit"
            placeholder="如 query_company_wiki"
            maxlength="64"
          />
        </el-form-item>

        <el-form-item label="展示名称" prop="name">
          <el-input v-model="form.name" placeholder="如 查询企业面经库" maxlength="128" />
        </el-form-item>
      </div>

      <el-form-item v-if="!isBuiltin" label="工具类型">
        <el-radio-group v-model="form.toolType" :disabled="isEdit">
          <el-radio-button value="HTTP_API">HTTP API 外部接口</el-radio-button>
          <el-radio-button value="MCP_HTTP">MCP Server 工具</el-radio-button>
        </el-radio-group>
      </el-form-item>

      <el-form-item label="功能描述（大模型据此决定是否触发该工具）" prop="description">
        <el-input
          v-model="form.description"
          type="textarea"
          :rows="2"
          maxlength="1000"
          show-word-limit
          placeholder="清晰说明该工具的适用场景、输入含义与返回信息，大模型会直接读取这段描述"
        />
      </el-form-item>

      <template v-if="!isBuiltin">
        <div class="grid-url">
          <el-form-item
            :label="form.toolType === 'MCP_HTTP' ? 'MCP Server URL' : '目标接口 URL（支持 {param} 路径占位符）'"
            prop="httpUrl"
          >
            <el-input
              v-model="form.httpUrl"
              placeholder="https://api.example.com/v1/search"
              maxlength="1000"
            />
          </el-form-item>

          <el-form-item v-if="form.toolType === 'HTTP_API'" label="请求方法">
            <el-select v-model="form.httpMethod">
              <el-option label="POST" value="POST" />
              <el-option label="GET" value="GET" />
              <el-option label="PUT" value="PUT" />
            </el-select>
          </el-form-item>

          <el-form-item v-else label="远端 MCP 工具名">
            <el-input
              v-model="form.mcpToolName"
              placeholder="留空默认同工具编码"
              maxlength="128"
            />
          </el-form-item>
        </div>

        <el-form-item prop="parametersSchema">
          <template #label>
            <div class="label-row">
              <span>入参 JSON Schema（Function Calling 参数定义）</span>
              <el-button link type="primary" size="small" @click="formatSchema">
                格式化校验
              </el-button>
            </div>
          </template>
          <el-input
            v-model="form.parametersSchema"
            type="textarea"
            :rows="6"
            class="mono-input"
            placeholder='{"type":"object","properties":{}}'
          />
        </el-form-item>

        <!-- 鉴权请求头 -->
        <el-form-item label="鉴权请求头（入库时 AES 加密保存，绝不回显明文）">
          <div class="headers-box">
            <div v-if="isEdit && tool?.hasAuthHeaders" class="headers-existing">
              <span>已配置：<code>{{ tool.authHeadersHint || '已加密' }}</code></span>
              <el-checkbox v-model="clearExistingHeaders">
                清空已有鉴权头
              </el-checkbox>
            </div>

            <div
              v-for="(pair, idx) in headerPairs"
              :key="idx"
              class="header-row"
            >
              <el-input v-model="pair.key" placeholder="Header 名，如 Authorization" />
              <el-input
                v-model="pair.value"
                type="password"
                show-password
                placeholder="Header 值，如 Bearer sk-xxx"
              />
              <el-button
                link
                type="danger"
                :icon="Delete"
                @click="removeHeaderPair(idx)"
              />
            </div>

            <div class="headers-foot">
              <el-button size="small" :icon="Plus" @click="addHeaderPair">
                {{ isEdit && tool?.hasAuthHeaders ? '新增/覆盖请求头' : '添加请求头' }}
              </el-button>
              <span class="headers-tip">
                {{ isEdit ? '不添加且不勾选清空时，保持原有加密头不变' : '留空则不附加鉴权头' }}
              </span>
            </div>
          </div>
        </el-form-item>
      </template>

      <div class="grid-3">
        <el-form-item label="超时时间（秒）">
          <el-input-number v-model="form.timeoutSeconds" :min="1" :max="60" />
        </el-form-item>

        <el-form-item label="排序权重（越小越靠前）">
          <el-input-number v-model="form.sortOrder" :min="0" :max="9999" />
        </el-form-item>

        <el-form-item label="状态">
          <el-switch
            v-model="form.status"
            :active-value="1"
            :inactive-value="0"
            active-text="启用"
            inactive-text="禁用"
          />
        </el-form-item>
      </div>
    </el-form>

    <template #footer>
      <el-button @click="emit('update:modelValue', false)">取消</el-button>
      <el-button type="primary" :loading="saving" @click="onSubmit">保存</el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.dlg-alert {
  margin-bottom: var(--mf-space-4);
}

.grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--mf-space-3);
}

.grid-url {
  display: grid;
  grid-template-columns: 1fr 170px;
  gap: var(--mf-space-3);
}

.grid-3 {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: var(--mf-space-3);
}

@media (width <= 640px) {
  .grid-2,
  .grid-url,
  .grid-3 {
    grid-template-columns: 1fr;
  }
}

.label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}

.mono-input :deep(textarea) {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  line-height: 1.5;
}

.headers-box {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-2);
  width: 100%;
  padding: var(--mf-space-3);
  background-color: var(--mf-bg-subtle);
  border: 1px solid var(--mf-border-subtle);
  border-radius: var(--mf-radius-md);
}

.headers-existing {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-3);
  align-items: center;
  justify-content: space-between;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
}

.header-row {
  display: grid;
  grid-template-columns: 1fr 1.4fr auto;
  gap: var(--mf-space-2);
  align-items: center;
}

.headers-foot {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-3);
  align-items: center;
}

.headers-tip {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}
</style>
