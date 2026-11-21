<script setup lang="ts">
import type { UploadRawFile, UploadRequestOptions } from 'element-plus'
import { ref } from 'vue'

import { BizError, formatDateTime, type UserProfileVO } from '@mindforge/shared'

import { profileApi } from '@/api/auth'
import { useAuthStore } from '@/stores/auth'

const props = defineProps<{
  profile: UserProfileVO | null
}>()

const emit = defineEmits<{
  updated: [profile: UserProfileVO]
}>()

const auth = useAuthStore()
const uploadingAvatar = ref(false)

const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const AVATAR_MAX_BYTES = 2 * 1024 * 1024

function beforeAvatarUpload(file: UploadRawFile): boolean {
  if (!AVATAR_TYPES.includes(file.type)) {
    ElMessage.error('头像只支持 JPG / PNG / WEBP / GIF')
    return false
  }
  if (file.size > AVATAR_MAX_BYTES) {
    ElMessage.error('头像不能超过 2MB')
    return false
  }
  return true
}

async function onUploadAvatar(options: UploadRequestOptions): Promise<void> {
  uploadingAvatar.value = true
  try {
    const updated = await profileApi.uploadAvatar(options.file)
    ElMessage.success('头像已更新')
    emit('updated', updated)
    await auth.fetchMe()
  } catch (e) {
    ElMessage.error(e instanceof BizError ? e.message : '头像上传失败')
  } finally {
    uploadingAvatar.value = false
  }
}
</script>

<template>
  <el-card class="profile__card">
    <template #header>
      <span class="profile__title">基本信息</span>
    </template>

    <div class="avatar">
      <el-upload
        class="avatar__upload"
        :show-file-list="false"
        :disabled="uploadingAvatar"
        :before-upload="beforeAvatarUpload"
        :http-request="onUploadAvatar"
        accept="image/jpeg,image/png,image/webp,image/gif"
      >
        <div v-loading="uploadingAvatar" class="avatar__box">
          <el-avatar :size="72" :src="props.profile?.avatarUrl || undefined">
            {{ (props.profile?.username ?? 'U').slice(0, 1).toUpperCase() }}
          </el-avatar>
        </div>
      </el-upload>
      <div class="avatar__meta">
        <span class="avatar__label">头像</span>
        <span class="avatar__hint">点击更换，支持 JPG / PNG / WEBP / GIF，不超过 2MB</span>
      </div>
    </div>

    <dl class="fields">
      <div class="fields__row">
        <dt>用户名</dt>
        <dd>{{ props.profile?.username ?? '-' }}</dd>
      </div>
      <div class="fields__row">
        <dt>邮箱</dt>
        <dd>{{ props.profile?.email ?? '-' }}</dd>
      </div>
      <div class="fields__row">
        <dt>手机号</dt>
        <dd>{{ props.profile?.phone ?? '-' }}</dd>
      </div>
      <div class="fields__row">
        <dt>注册时间</dt>
        <dd>{{ formatDateTime(props.profile?.createdAt) }}</dd>
      </div>
    </dl>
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

.avatar {
  display: flex;
  align-items: center;
  gap: var(--mf-space-4);
  padding-bottom: var(--mf-space-4);
  margin-bottom: var(--mf-space-2);
  border-bottom: 1px solid var(--mf-border-soft);
}

.avatar__upload {
  flex: none;
}

.avatar__box {
  cursor: pointer;
  border-radius: 50%;
  transition: opacity 0.2s;
}

.avatar__box:hover {
  opacity: 0.85;
}

.avatar__meta {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-1);
}

.avatar__label {
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
}

.avatar__hint {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.fields {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-3);
  margin: 0;
}

.fields__row {
  display: flex;
  gap: var(--mf-space-4);
  font-size: var(--mf-font-sm);
}

.fields__row dt {
  flex: none;
  width: 80px;
  color: var(--mf-text-tertiary);
}

.fields__row dd {
  margin: 0;
  word-break: break-all;
}
</style>
