<script setup lang="ts">
import { Monitor, Refresh, SwitchButton } from '@element-plus/icons-vue'
import { onMounted, ref } from 'vue'

import { BizError, formatDateTime, type SessionVO } from '@mindforge/shared'

import { authApi } from '@/api/auth'

const loading = ref(false)
const sessions = ref<SessionVO[]>([])
const revokingId = ref<string | null>(null)
const revokingOthers = ref(false)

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
          <p class="session-card__subtitle">查看并管理当前账号在用户端活跃的登录设备与会话</p>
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
            @click="onRevokeOthers"
          >
            下线其他所有设备
          </el-button>
        </div>
      </div>
    </template>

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
  background-color: var(--mf-glass-card);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-xl);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.03);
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
  border-color: rgba(16, 185, 129, 0.3);
  background: rgba(16, 185, 129, 0.04);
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
  background: rgba(16, 185, 129, 0.15);
  color: #10b981;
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
