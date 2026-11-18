<script setup lang="ts">
import { VideoPlay } from '@element-plus/icons-vue'
import { ref, watch } from 'vue'

import {
  BizError,
  type AgentToolTestResultVO,
  type AgentToolVO,
} from '@mindforge/shared'

import { agentApi } from '@/api/agent'
import StatusTag from '@/components/StatusTag.vue'

const props = defineProps<{
  modelValue: boolean
  tool: AgentToolVO | null
}>()

const emit = defineEmits<{
  'update:modelValue': [v: boolean]
}>()

const argsText = ref('{}')
const knowledgeBaseId = ref('')
const running = ref(false)
const result = ref<AgentToolTestResultVO | null>(null)

/** 根据 JSON Schema 自动生成一份占位入参，减少管理员手写成本 */
function sampleArgsFromSchema(schemaStr: string | null): string {
  if (!schemaStr) return '{}'
  try {
    const schema = JSON.parse(schemaStr) as {
      properties?: Record<string, { type?: string; default?: unknown; enum?: unknown[] }>
    }
    const propsMap = schema?.properties
    if (!propsMap || typeof propsMap !== 'object') return '{}'

    const sample: Record<string, unknown> = {}
    for (const [k, def] of Object.entries(propsMap)) {
      if (def.default !== undefined) sample[k] = def.default
      else if (Array.isArray(def.enum) && def.enum.length) sample[k] = def.enum[0]
      else if (def.type === 'integer' || def.type === 'number') sample[k] = 5
      else if (def.type === 'boolean') sample[k] = false
      else if (def.type === 'array') sample[k] = []
      else sample[k] = ''
    }
    return JSON.stringify(sample, null, 2)
  } catch {
    return '{}'
  }
}

watch(
  () => [props.modelValue, props.tool] as const,
  ([open, t]) => {
    if (open && t) {
      argsText.value = sampleArgsFromSchema(t.parametersSchema)
      knowledgeBaseId.value = ''
      result.value = null
    }
  },
)

async function onRun(): Promise<void> {
  if (!props.tool) return
  let parsedArgs: Record<string, unknown> = {}
  const trimmed = argsText.value.trim()
  if (trimmed) {
    try {
      const val = JSON.parse(trimmed)
      if (!val || typeof val !== 'object' || Array.isArray(val)) {
        ElMessage.warning('入参必须是 JSON 对象，如 {"keyword": "字节"}')
        return
      }
      parsedArgs = val as Record<string, unknown>
    } catch {
      ElMessage.warning('入参 JSON 格式不正确')
      return
    }
  }

  running.value = true
  result.value = null
  try {
    result.value = await agentApi.testTool(props.tool.id, {
      arguments: parsedArgs,
      knowledgeBaseId: knowledgeBaseId.value.trim() || undefined,
    })
  } catch (e) {
    ElMessage.error(e instanceof BizError ? e.message : '试运行失败')
  } finally {
    running.value = false
  }
}
</script>

<template>
  <el-dialog
    :model-value="modelValue"
    :title="tool ? `在线试运行 · ${tool.name}` : '在线试运行'"
    width="min(720px, 94vw)"
    append-to-body
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div v-if="tool" class="test">
      <div class="test__meta">
        <code class="test__code">{{ tool.code }}</code>
        <StatusTag :tone="tool.toolType === 'BUILTIN' ? 'info' : tool.toolType === 'MCP_HTTP' ? 'warning' : 'success'">
          {{ tool.toolType }}
        </StatusTag>
        <span v-if="tool.httpUrl" class="test__url">{{ tool.httpUrl }}</span>
      </div>

      <p class="test__desc">{{ tool.description }}</p>

      <div class="test__field">
        <label class="test__label">调用入参（JSON 对象）</label>
        <el-input
          v-model="argsText"
          type="textarea"
          :rows="6"
          class="mono-input"
          placeholder="{}"
        />
      </div>

      <div v-if="tool.code === 'search_knowledge_base'" class="test__field">
        <label class="test__label">测试知识库 ID（可选，不填则仅查官方系统智库）</label>
        <el-input v-model="knowledgeBaseId" placeholder="雪花 ID，留空即可测试官方智库" />
      </div>

      <div class="test__bar">
        <el-button type="primary" :icon="VideoPlay" :loading="running" @click="onRun">
          立即试运行
        </el-button>
        <span class="test__tip">将以当前管理员身份执行一次真实调用，并返回截断后的原始输出</span>
      </div>

      <div v-if="result" class="test__result" :class="result.success ? 'test__result--ok' : 'test__result--err'">
        <div class="test__result-head">
          <StatusTag :tone="result.success ? 'success' : 'danger'">
            {{ result.success ? '执行成功' : '执行失败' }}
          </StatusTag>
          <span class="test__ms">耗时 {{ result.durationMs }} ms</span>
          <span class="test__summary">{{ result.summary }}</span>
        </div>
        <pre class="test__output">{{ result.output }}</pre>
      </div>
    </div>

    <template #footer>
      <el-button @click="emit('update:modelValue', false)">关闭</el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.test {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-3);
}

.test__meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-2);
  align-items: center;
}

.test__code {
  padding: 2px 8px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: var(--mf-font-xs);
  color: var(--mf-primary-text);
  background-color: var(--mf-primary-subtle);
  border-radius: var(--mf-radius-sm);
}

.test__url {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
  overflow-wrap: anywhere;
}

.test__desc {
  margin: 0;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
}

.test__field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.test__label {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
}

.mono-input :deep(textarea) {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  line-height: 1.5;
}

.test__bar {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-3);
  align-items: center;
}

.test__tip {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.test__result {
  padding: var(--mf-space-3);
  border-radius: var(--mf-radius-md);
  border: 1px solid var(--mf-border-subtle);
  background-color: var(--mf-bg-subtle);
}

.test__result--ok {
  border-color: var(--mf-success-subtle);
}

.test__result--err {
  border-color: var(--mf-danger-subtle);
}

.test__result-head {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-2);
  align-items: center;
  margin-bottom: var(--mf-space-2);
  font-size: var(--mf-font-xs);
}

.test__ms {
  color: var(--mf-text-tertiary);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

.test__summary {
  color: var(--mf-text-primary);
  font-weight: var(--mf-weight-medium);
}

.test__output {
  max-height: 280px;
  margin: 0;
  padding: var(--mf-space-3);
  overflow: auto;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  line-height: 1.6;
  color: var(--mf-text-secondary);
  background-color: var(--mf-bg-surface);
  border-radius: var(--mf-radius-sm);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
