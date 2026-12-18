<script setup lang="ts">
import { Monitor, Refresh, SwitchButton } from '@element-plus/icons-vue'
import { computed, ref, watch } from 'vue'

import { BizError, formatDateTime, type SessionVO } from '@mindforge/shared'

import { authApi } from '@/api/auth'

const visible = defineModel<boolean>({ required: true })

const loading = ref(false)
const sessions = ref<SessionVO[]>([])
const revokingId = ref<string | null>(null)
const revokingOthers = ref(false)

/** 旧版 token 没有 sid 时后端标不出 current，必须禁用「下线其他所有设备」 */
const hasCurrent = computed(() => sessions.value.some((s) => s.current))

function fail(e: unknown, fallback: string): void {
  ElMessage.error(e instanceof BizError ? e.message : fallback)
}

async function loadSessions(): Promise<void> {
  loading.value = true
  try {
    sessions.value = await authApi.listSessions()
  } catch (e) {
    fail(e, '加载管理端会话设备失败')
  } finally {
    loading.value = false
  }
}

async function onRevoke(s: SessionVO): Promise<void> {
  try {
    await ElMessageBox.confirm(
      `确定下线设备「${s.deviceName || s.ip}」吗？下线后该设备访问后台将被拦截。`,
      '下线管理端设备',
      {
        type: 'warning',
        confirmButtonText: '下线',
        cancelButtonText: '取消',
      },
    )
  } catch {
    return
  }

  revokingId.value = s.sessionId
  try {
    await authApi.revokeSession(s.sessionId)
    ElMessage.success('设备已下线')
    await loadSessions()
  } catch (e) {
    fail(e, '下线设备失败')
  } finally {
    revokingId.value = null
  }
}

async function onRevokeOthers(): Promise<void> {
  if (!hasCurrent.value) {
    ElMessage.warning('当前会话无法识别，请重新登录后再操作')
    return
  }
  try {
    await ElMessageBox.confirm(
      '确定下线除当前本机外的所有其他管理端登录会话吗？',
      '一键下线其他设备',
      {
        type: 'warning',
        confirmButtonText: '全部下线',
        cancelButtonText: '取消',
      },
    )
  } catch {
    return
  }

  revokingOthers.value = true
  try {
    const count = await authApi.revokeOtherSessions()
    ElMessage.success(`已下线 ${count} 台其他管理设备`)
    await loadSessions()
  } catch (e) {
    fail(e, '操作失败')
  } finally {
    revokingOthers.value = false
  }
}

watch(visible, (open) => {
  if (open) {
    void loadSessions()
  }
})
</script>

<template>
  <el-dialog
    v-model="visible"
    title="登录设备与会话管理"
    width="min(640px, 94vw)"
    append-to-body
    :close-on-click-modal="false"
  >
    <div class="session-modal">
      <div class="session-modal__toolbar">
        <p class="session-modal__desc">
          如发现异常登录设备可立即剔除。
        </p>
        <div class="session-modal__btns">
          <el-button size="small" :icon="Refresh" :loading="loading" @click="loadSessions">
            刷新
          </el-button>
          <el-button
            v-if="sessions.length > 1"
            size="small"
            type="danger"
            plain
            :icon="SwitchButton"
            :loading="revokingOthers"
            :disabled="!hasCurrent"
            @click="onRevokeOthers"
          >
            下线其他所有设备
          </el-button>
        </div>
      </div>

      <el-alert
        v-if="sessions.length && !hasCurrent"
        type="warning"
        :closable="false"
        show-icon
        class="session-modal__warn"
        title="当前会话无法识别"
      >
        可能是旧版登录凭证。请重新登录后再管理其他设备，避免误踢当前设备。
      </el-alert>

      <div v-loading="loading" class="session-list">
        <div
          v-for="s in sessions"
          :key="s.sessionId"
          class="session-row"
          :class="{ 'session-row--current': s.current }"
        >
          <div class="session-row__left">
            <div class="session-row__icon">
              <el-icon><Monitor /></el-icon>
            </div>
            <div class="session-row__details">
              <div class="session-row__name-line">
                <span class="session-row__name">{{ s.deviceName || '未知管理终端' }}</span>
                <el-tag v-if="s.current" size="small" type="success" effect="plain" round>
                  当前本机
                </el-tag>
              </div>
              <div class="session-row__meta">
                <span>IP: {{ s.ip }}</span>
                <span class="sep">·</span>
                <span>登录时间: {{ formatDateTime(s.createdAt) }}</span>
                <span class="sep">·</span>
                <span>最近活跃: {{ formatDateTime(s.lastActiveAt) }}</span>
              </div>
            </div>
          </div>

          <div class="session-row__right">
            <el-button
              v-if="!s.current"
              size="small"
              type="danger"
              link
              :loading="revokingId === s.sessionId"
              @click="onRevoke(s)"
            >
              下线
            </el-button>
            <span v-else class="session-row__self">当前会话</span>
          </div>
        </div>

        <el-empty
          v-if="!loading && !sessions.length"
          description="暂无活跃会话记录"
          :image-size="64"
        />
      </div>
    </div>

    <template #footer>
      <el-button @click="visible = false">关闭</el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.session-modal {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-4);
}
.session-modal__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--mf-space-3);
  padding-bottom: var(--mf-space-3);
  border-bottom: 1px solid var(--mf-border-soft);
}
.session-modal__desc {
  margin: 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
  line-height: 1.5;
}
.session-modal__btns {
  display: flex;
  align-items: center;
  gap: var(--mf-space-2);
  flex-shrink: 0;
}
.session-modal__warn {
  margin-bottom: var(--mf-space-3);
}

.session-list {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-3);
  max-height: 380px;
  overflow-y: auto;
}
.session-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--mf-space-3) var(--mf-space-4);
  border-radius: var(--mf-radius-lg);
  border: 1px solid var(--mf-border-soft);
  background: var(--mf-bg-surface-soft, rgba(0, 0, 0, 0.02));
  transition: all 0.2s ease;
}
.session-row--current {
  border-color: color-mix(in srgb, var(--mf-success) 35%, transparent);
  background: color-mix(in srgb, var(--mf-success) 5%, transparent);
}
.session-row__left {
  display: flex;
  align-items: center;
  gap: var(--mf-space-3);
  min-width: 0;
}
.session-row__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--mf-fill-secondary, rgba(0, 0, 0, 0.05));
  color: var(--mf-text-secondary);
  font-size: 18px;
  flex-shrink: 0;
}
.session-row--current .session-row__icon {
  background: var(--mf-success-subtle);
  color: var(--mf-success-text);
}
.session-row__details {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.session-row__name-line {
  display: flex;
  align-items: center;
  gap: var(--mf-space-2);
}
.session-row__name {
  font-size: var(--mf-font-sm);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-primary);
}
.session-row__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--mf-space-1);
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}
.sep {
  opacity: 0.5;
}
.session-row__right {
  flex-shrink: 0;
  margin-left: var(--mf-space-3);
}
.session-row__self {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}
</style>
