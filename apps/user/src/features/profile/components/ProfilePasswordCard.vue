<script setup lang="ts">
import { Lock } from '@element-plus/icons-vue'
import type { FormInstance, FormRules } from 'element-plus'
import { reactive, ref } from 'vue'

import { BizError } from '@mindforge/shared'

import { authApi } from '@/api/auth'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const pwdRef = ref<FormInstance>()
const savingPwd = ref(false)
const pwdForm = reactive({ oldPassword: '', newPassword: '', confirm: '' })

const pwdRules: FormRules<typeof pwdForm> = {
  oldPassword: [{ required: true, message: '请输入原密码', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, max: 64, message: '密码长度需在 6~64 位之间', trigger: 'blur' },
    { pattern: /^\S+$/, message: '密码不能包含空格', trigger: 'blur' },
  ],
  confirm: [
    { required: true, message: '请再输入一次新密码', trigger: 'blur' },
    {
      validator: (_rule, value: string, callback) => {
        if (value !== pwdForm.newPassword) callback(new Error('两次输入的新密码不一致'))
        else callback()
      },
      trigger: 'blur',
    },
  ],
}

function fail(e: unknown, fallback: string): void {
  ElMessage.error(e instanceof BizError ? e.message : fallback)
}

async function onChangePassword(): Promise<void> {
  const valid = await pwdRef.value?.validate().catch(() => false)
  if (!valid) return

  savingPwd.value = true
  try {
    await authApi.changePassword({
      oldPassword: pwdForm.oldPassword,
      newPassword: pwdForm.newPassword,
    })
    ElMessage.success('密码已修改，请重新登录')
    pwdForm.oldPassword = pwdForm.newPassword = pwdForm.confirm = ''
    auth.reset()
    location.assign('/login')
  } catch (e) {
    fail(e, '修改密码失败')
  } finally {
    savingPwd.value = false
  }
}
</script>

<template>
  <el-card class="profile__card">
    <template #header>
      <span class="profile__title">修改密码</span>
    </template>

    <el-form ref="pwdRef" :model="pwdForm" :rules="pwdRules" label-position="top">
      <el-form-item label="原密码" prop="oldPassword">
        <el-input
          v-model="pwdForm.oldPassword"
          type="password"
          :prefix-icon="Lock"
          show-password
          autocomplete="current-password"
        />
      </el-form-item>

      <el-form-item label="新密码" prop="newPassword">
        <el-input
          v-model="pwdForm.newPassword"
          type="password"
          :prefix-icon="Lock"
          placeholder="6~64 位"
          show-password
          autocomplete="new-password"
        />
      </el-form-item>

      <el-form-item label="确认新密码" prop="confirm">
        <el-input
          v-model="pwdForm.confirm"
          type="password"
          :prefix-icon="Lock"
          show-password
          autocomplete="new-password"
        />
      </el-form-item>

      <p class="profile__hint">改完密码后需要重新登录。</p>

      <el-button type="primary" :loading="savingPwd" @click="onChangePassword">
        修改密码
      </el-button>
    </el-form>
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

.profile__hint {
  margin: 0 0 var(--mf-space-4);
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}
</style>
