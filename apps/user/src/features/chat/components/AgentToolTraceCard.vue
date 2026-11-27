<script setup lang="ts">
import {
  ArrowDown,
  ArrowRight,
  CircleCheck,
  CircleClose,
  Connection,
  Loading,
} from '@element-plus/icons-vue'
import { computed, ref, watch } from 'vue'

import type { ChatToolTraceItem } from '@mindforge/shared'

const props = withDefaults(
  defineProps<{
    items: ChatToolTraceItem[]
    /** 是否正在流式执行中；运行中默认展开，完成后允许折叠 */
    streaming?: boolean
  }>(),
  { streaming: false },
)

const expanded = ref(props.streaming)
const openArgIds = ref<Record<string, boolean>>({})

watch(
  () => props.streaming,
  (isStreaming) => {
    if (isStreaming) expanded.value = true
  },
)

const runningCount = computed(() => props.items.filter((i) => i.status === 'running').length)
const failedCount = computed(
  () => props.items.filter((i) => i.status === 'error' || i.status === 'failed').length,
)
const totalDurationMs = computed(() =>
  props.items.reduce((acc, item) => acc + (item.durationMs ?? item.costMs ?? 0), 0),
)

const headerSummary = computed(() => {
  if (runningCount.value > 0) {
    const running = props.items.find((i) => i.status === 'running')
    return `正在为你查询：${running?.displayName || running?.toolName || running?.name || '处理中'}…`
  }
  const failText = failedCount.value > 0 ? `（${failedCount.value} 项失败）` : ''
  const msText = totalDurationMs.value > 0 ? ` · 共 ${totalDurationMs.value}ms` : ''
  return `已为你查询 ${props.items.length} 次${failText}${msText}`
})

function toolTypeLabel(toolType?: string): string {
  if (!toolType) return '内置'
  switch (toolType.toUpperCase()) {
    case 'BUILTIN':
      return '内置'
    case 'HTTP_API':
    case 'HTTP':
      return '外部服务'
    case 'MCP_HTTP':
    case 'MCP':
      return '外部工具'
    case 'SKILL':
      return '技能'
    default:
      return toolType
  }
}

function getItemKey(item: ChatToolTraceItem, index: number): string {
  return String(item.callId || item.id || item.toolName || item.name || index)
}

function hasArgs(item: ChatToolTraceItem): boolean {
  const args = item.arguments as unknown
  if (args) {
    if (typeof args === 'object' && Object.keys(args as object).length > 0) return true
    if (typeof args === 'string' && args.trim().length > 0) return true
  }
  return !!item.input?.trim()
}

function toggleArgs(key: string): void {
  openArgIds.value[key] = !openArgIds.value[key]
}

function getArgsContent(item: ChatToolTraceItem): string {
  const args = item.arguments as unknown
  if (args) {
    if (typeof args === 'object' && Object.keys(args as object).length > 0) {
      try {
        return JSON.stringify(args, null, 2)
      } catch {
        return String(args)
      }
    }
    if (typeof args === 'string' && args.trim().length > 0) {
      try {
        return JSON.stringify(JSON.parse(args), null, 2)
      } catch {
        return args
      }
    }
  }
  return item.input || ''
}
</script>

<template>
  <div v-if="items.length" class="trace">
    <button
      type="button"
      class="trace__head"
      :aria-expanded="expanded"
      @click="expanded = !expanded"
    >
      <span class="trace__head-left">
        <el-icon v-if="runningCount > 0" class="trace__icon trace__icon--spin is-loading">
          <Loading />
        </el-icon>
        <el-icon v-else class="trace__icon trace__icon--ok">
          <Connection />
        </el-icon>
        <span class="trace__title">{{ headerSummary }}</span>
      </span>
      <el-icon class="trace__chevron">
        <ArrowDown v-if="expanded" />
        <ArrowRight v-else />
      </el-icon>
    </button>

    <div v-show="expanded" class="trace__body">
      <div
        v-for="(item, index) in items"
        :key="getItemKey(item, index)"
        class="trace__item mf-bubble-in"
        :class="item.status === 'failed' ? 'trace__item--error' : `trace__item--${item.status}`"
      >
        <div class="trace__row">
          <el-icon v-if="item.status === 'running'" class="row-icon row-icon--running is-loading">
            <Loading />
          </el-icon>
          <el-icon v-else-if="item.status === 'success'" class="row-icon row-icon--ok">
            <CircleCheck />
          </el-icon>
          <el-icon v-else class="row-icon row-icon--err">
            <CircleClose />
          </el-icon>

          <span class="trace__step">第 {{ item.step ?? index + 1 }} 步</span>
          <span class="trace__name">{{ item.displayName || item.toolName || item.name }}</span>
          <span
            class="trace__badge"
            :class="`trace__badge--${item.toolType ? item.toolType.toLowerCase() : 'builtin'}`"
          >
            {{ toolTypeLabel(item.toolType) }}
          </span>

          <span
            v-if="(item.durationMs ?? item.costMs) !== null && (item.durationMs ?? item.costMs) !== undefined"
            class="trace__ms"
          >
            {{ item.durationMs ?? item.costMs }}ms
          </span>

          <button
            v-if="hasArgs(item)"
            type="button"
            class="trace__arg-btn"
            @click="toggleArgs(getItemKey(item, index))"
          >
            {{ openArgIds[getItemKey(item, index)] ? '收起参数' : '查看参数' }}
          </button>
        </div>

        <p v-if="item.summary || item.outputSummary" class="trace__summary">
          {{ item.summary || item.outputSummary }}
        </p>

        <pre
          v-if="openArgIds[getItemKey(item, index)] && hasArgs(item)"
          class="trace__args"
        >{{ getArgsContent(item) }}</pre>
      </div>
    </div>
  </div>
</template>

<style scoped>
.trace {
  margin-bottom: var(--mf-space-3);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-md);
  background-color: var(--mf-glass-card);
  overflow: hidden;
}
.trace__head {
  display: flex;
  gap: var(--mf-space-2);
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 7px var(--mf-space-3);
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
  cursor: pointer;
  background: transparent;
  border: none;
  text-align: left;
  transition: background-color var(--mf-duration-fast) var(--mf-ease-out);
}
.trace__head:hover { background-color: var(--mf-glass-tint); }
.trace__head-left {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  min-width: 0;
}
.trace__icon { flex: none; font-size: 14px; }
.trace__icon--spin { color: var(--mf-primary); }
.trace__icon--ok { color: var(--mf-primary-text); }
.trace__title {
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.trace__chevron { flex: none; color: var(--mf-text-tertiary); }
.trace__body {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 6px var(--mf-space-3) var(--mf-space-2);
  border-top: 1px solid var(--mf-glass-border-soft);
}
.trace__item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px 8px;
  border-radius: var(--mf-radius-sm);
  background-color: var(--mf-bg-subtle);
}
.trace__item--error { border-left: 2px solid var(--mf-danger-text); }
.trace__row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  font-size: var(--mf-font-xs);
}
.row-icon { flex: none; font-size: 13px; }
.row-icon--running { color: var(--mf-primary); }
.row-icon--ok { color: var(--mf-success-text); }
.row-icon--err { color: var(--mf-danger-text); }
.trace__step, .trace__ms {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px;
  color: var(--mf-text-tertiary);
}
.trace__name { font-weight: var(--mf-weight-medium); color: var(--mf-text-primary); }
.trace__badge {
  padding: 0 6px;
  font-size: 11px;
  line-height: 17px;
  border-radius: var(--mf-radius-pill);
  color: var(--mf-text-secondary);
  background-color: var(--mf-glass-tint-strong);
}
.trace__badge--builtin { color: var(--mf-info-text); background-color: var(--mf-info-subtle); }
.trace__badge--http_api, .trace__badge--http { color: var(--mf-success-text); background-color: var(--mf-success-subtle); }
.trace__badge--mcp_http, .trace__badge--mcp { color: var(--mf-warning-text); background-color: var(--mf-warning-subtle); }
.trace__badge--skill { color: var(--mf-primary-text); background-color: var(--mf-primary-subtle); }
.trace__arg-btn {
  margin-left: auto;
  padding: 0 4px;
  font-size: 11px;
  color: var(--mf-primary-text);
  cursor: pointer;
  background: none;
  border: none;
}
.trace__arg-btn:hover { text-decoration: underline; }
.trace__summary { margin: 0; padding-left: 19px; font-size: 12px; line-height: 1.5; color: var(--mf-text-secondary); }
.trace__args {
  margin: 2px 0 0 19px;
  padding: 6px 8px;
  max-height: 140px;
  overflow: auto;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px;
  line-height: 1.45;
  color: var(--mf-text-secondary);
  background-color: var(--mf-glass-card);
  border-radius: 4px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
