<script setup lang="ts">
import { Monitor, Refresh, SwitchButton } from '@element-plus/icons-vue'
import { computed, onMounted, ref } from 'vue'

import { BizError, formatDateTime, type SessionVO } from '@mindforge/shared'

import { authApi } from '@/api/auth'

const loading = ref(false)
const sessions = ref<SessionVO[]>([])
const revokingId = ref<string | null>(null)
const revokingOthers = ref(false)

/**
 * 列表里能不能找到「当前本机」。
 * 旧版 access token 没有 sid claim 时，后端无法标出 current —— 这时
 * 「退出其他所有设备」必须禁用，否则可能把当前设备也当成「其他设备」踢掉。
 */
const hasCurrent = computed(() => sessions.value.some((s) => s.current))

function fail(e: unknown, fallback: string): void {
  ElMessage.error(e instanceof BizError ? e.message : fallback)
}

async function loadSessions(): Promise<void> {
  loading.value = true
  try {
    sessions.value = await authApi.listSessions()
  } catch (e) {
    fail(e, '加载登录设备失败')
  } finally {
    loading.value = false
  }
}

async function onRevokeSession(session: SessionVO): Promise<void> {
  try {
    await ElMessageBox.confirm(
      `确定下线设备「${session.deviceName || session.ip}」吗？下线后该设备需重新登录。`,
      '下线设备',
      {
        type: 'warning',
        confirmButtonText: '下线',
        cancelButtonText: '取消',
      },
    )
  } catch {
    return
  }

  revokingId.value = session.sessionId
  try {
    await authApi.revokeSession(session.sessionId)
    ElMessage.success('设备已成功下线')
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
    await ElMessageBox.confirm('确定下线除当前本机外的所有其他登录设备吗？', '下线其他所有设备', {
      type: 'warning',
      confirmButtonText: '全部下线',
      cancelButtonText: '取消',
    })
  } catch {
    return
  }

  revokingOthers.value = true
  try {
    const count = await authApi.revokeOtherSessions()
    ElMessage.success(`已下线 ${count} 台其他设备`)
    await loadSessions()
  } catch (e) {
    fail(e, '操作失败')
  } finally {
    revokingOthers.value = false
  }
}

onMounted(loadSessions)
</script>

<template>
  <el-card class="profile__card">
    <template #header>
      <div class="session-card__head">
        <div>
          <span class="profile__title">登录设备与安全</span>
          <p class="session-card__subtitle">管理当前登录的设备</p>
        </div>
        <div class="session-card__actions">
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
    </template>

    <el-alert
      v-if="sessions.length && !hasCurrent"
      type="warning"
      :closable="false"
      show-icon
      class="session-list__warn"
      title="当前会话无法识别"
    >
      可能是旧版登录凭证。请重新登录后再管理其他设备，避免误踢当前设备。
    </el-alert>

    <div v-loading="loading" class="session-list">
      <div
        v-for="s in sessions"
        :key="s.sessionId"
        class="session-item"
        :class="{ 'session-item--current': s.current }"
      >
        <div class="session-item__left">
          <div class="session-item__icon">
            <el-icon><Monitor /></el-icon>
          </div>
          <div class="session-item__info">
            <div class="session-item__title-row">
              <span class="session-item__name">{{ s.deviceName || '未知设备' }}</span>
              <el-tag v-if="s.current" size="small" type="success" effect="plain" round>
                当前本机
              </el-tag>
            </div>
            <div class="session-item__meta">
              <span>IP: {{ s.ip }}</span>
              <span class="dot">·</span>
              <span>登录: {{ formatDateTime(s.createdAt) }}</span>
              <span class="dot">·</span>
              <span>活跃: {{ formatDateTime(s.lastActiveAt) }}</span>
            </div>
          </div>
        </div>

        <div class="session-item__right">
          <el-button
            v-if="!s.current"
            size="small"
            type="danger"
            link
            :loading="revokingId === s.sessionId"
            @click="onRevokeSession(s)"
          >
            下线
          </el-button>
          <span v-else class="session-item__self-label">本机使用中</span>
        </div>
      </div>
    </div>
  </el-card>
</template>

<style scoped>
.profile__card {
  padding: var(--mf-space-2) 0;
}

.profile__title {
  font-weight: var(--mf-weight-semibold);
  letter-spacing: -0.01em;
}

.session-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--mf-space-4);
}

.session-card__subtitle {
  margin: var(--mf-space-1) 0 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.session-card__actions {
  display: flex;
  align-items: center;
  gap: var(--mf-space-2);
}

.session-list__warn {
  margin-bottom: var(--mf-space-3);
}

.session-list {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-3);
}

.session-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--mf-space-3) var(--mf-space-4);
  border-radius: var(--mf-radius-lg);
  border: 1px solid var(--mf-border-soft);
  background: var(--mf-bg-surface-soft, rgba(255, 255, 255, 0.04));
  transition: all 0.2s ease;
}

.session-item--current {
  border-color: color-mix(in srgb, var(--mf-success) 35%, transparent);
  background: color-mix(in srgb, var(--mf-success) 5%, transparent);
}

.session-item__left {
  display: flex;
  align-items: center;
  gap: var(--mf-space-3);
  min-width: 0;
}

.session-item__icon {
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

.session-item--current .session-item__icon {
  background: var(--mf-success-subtle);
  color: var(--mf-success-text);
}

.session-item__info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.session-item__title-row {
  display: flex;
  align-items: center;
  gap: var(--mf-space-2);
}

.session-item__name {
  font-size: var(--mf-font-sm);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-primary);
}

.session-item__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--mf-space-1);
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.dot {
  opacity: 0.6;
}

.session-item__right {
  flex-shrink: 0;
  margin-left: var(--mf-space-4);
}

.session-item__self-label {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}
</style>
