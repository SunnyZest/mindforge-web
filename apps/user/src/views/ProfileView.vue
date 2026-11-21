<script setup lang="ts">
import { onMounted, ref } from 'vue'

import { BizError, type UserProfileVO } from '@mindforge/shared'

import { profileApi } from '@/api/auth'
import {
  ProfileBasicCard,
  ProfileEditCard,
  ProfilePasswordCard,
  ProfileSessionCard,
} from '@/features/profile'

const loading = ref(false)
const profile = ref<UserProfileVO | null>(null)

function fail(e: unknown, fallback: string): void {
  ElMessage.error(e instanceof BizError ? e.message : fallback)
}

async function load(): Promise<void> {
  loading.value = true
  try {
    profile.value = await profileApi.get()
  } catch (e) {
    fail(e, '加载个人资料失败')
  } finally {
    loading.value = false
  }
}

function onProfileUpdated(data: UserProfileVO): void {
  profile.value = data
}

onMounted(load)
</script>

<template>
  <div v-loading="loading" class="profile">
    <ProfileBasicCard
      v-reveal="{ duration: 480, beam: true }"
      :profile="profile"
      @updated="onProfileUpdated"
    />

    <ProfileEditCard :profile="profile" @updated="onProfileUpdated" />

    <ProfileSessionCard />

    <ProfilePasswordCard />
  </div>
</template>

<style scoped>
.profile {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-6);
  max-width: 720px;
  margin: 0 auto;
}
</style>
