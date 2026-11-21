<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'
import { reactive, ref, watch } from 'vue'

import { BizError, type UserProfileVO } from '@mindforge/shared'

import { profileApi } from '@/api/auth'
import { useAuthStore } from '@/stores/auth'

const props = defineProps<{
  profile: UserProfileVO | null
}>()

const emit = defineEmits<{
  updated: [profile: UserProfileVO]
}>()

const auth = useAuthStore()
const profileRef = ref<FormInstance>()
const savingProfile = ref(false)
const profileForm = reactive({ nickname: '' })

const profileRules: FormRules<typeof profileForm> = {
  nickname: [{ max: 32, message: '昵称最长 32 个字符', trigger: 'blur' }],
}

const reminderOn = ref(true)
const savingReminder = ref(false)

watch(
  () => props.profile,
  (val) => {
    if (val) {
      profileForm.nickname = val.nickname ?? ''
      reminderOn.value = (val.reminderEnabled ?? 1) === 1
    }
  },
  { immediate: true },
)

function fail(e: unknown, fallback: string): void {
  ElMessage.error(e instanceof BizError ? e.message : fallback)
}

async function onSaveProfile(): Promise<void> {
  const valid = await profileRef.value?.validate().catch(() => false)
  if (!valid) return

  savingProfile.value = true
  try {
    const updated = await profileApi.update({
      nickname: profileForm.nickname.trim() || undefined,
    })
    ElMessage.success('已保存')
    emit('updated', updated)
    await auth.fetchMe()
  } catch (e) {
    fail(e, '保存失败')
  } finally {
    savingProfile.value = false
  }
}

async function beforeReminderChange(): Promise<boolean> {
  const next = !reminderOn.value
  savingReminder.value = true
  try {
    const data = await profileApi.update({ reminderEnabled: next })
    emit('updated', data)
    ElMessage.success(next ? '已开启邮件提醒' : '已关闭邮件提醒')
    return true
  } catch (e) {
    fail(e, '保存提醒设置失败')
    return false
  } finally {
    savingReminder.value = false
  }
}
</script>

<template>
  <div class="edit-cards">
    <el-card class="profile__card">
      <template #header>
        <span class="profile__title">可修改的资料</span>
      </template>

      <el-form ref="profileRef" :model="profileForm" :rules="profileRules" label-position="top">
        <el-form-item label="昵称" prop="nickname">
          <el-input v-model="profileForm.nickname" placeholder="留空则保持不变" maxlength="64" />
        </el-form-item>

        <el-button type="primary" :loading="savingProfile" @click="onSaveProfile"> 保存 </el-button>
      </el-form>
    </el-card>

    <el-card class="profile__card">
      <template #header>
        <span class="profile__title">通知提醒</span>
      </template>

      <div class="reminder">
        <div class="reminder__text">
          <span class="reminder__label">面试与待办邮件提醒</span>
          <span class="reminder__hint">
            日程开始前 24 小时内，把这段时间的安排汇总成一封邮件，一天最多一封。
          </span>
        </div>
        <el-switch
          v-model="reminderOn"
          :loading="savingReminder"
          :disabled="!props.profile?.email"
          :before-change="beforeReminderChange"
        />
      </div>

      <p class="reminder__foot">
        <template v-if="props.profile?.email">
          发送到 {{ props.profile?.email }}；邮箱未验证、或日程已完成 / 已取消的不会发送。
        </template>
        <template v-else> 还没绑定邮箱，暂时无法接收提醒。 </template>
      </p>
    </el-card>
  </div>
</template>

<style scoped>
.edit-cards {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-6);
}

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

.reminder {
  display: flex;
  align-items: center;
  gap: var(--mf-space-4);
}

.reminder__text {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--mf-space-1);
  min-width: 0;
}

.reminder__label {
  font-size: var(--mf-font-sm);
}

.reminder__hint {
  font-size: var(--mf-font-xs);
  line-height: 1.5;
  color: var(--mf-text-tertiary);
}

.reminder__foot {
  margin: var(--mf-space-3) 0 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}
</style>
