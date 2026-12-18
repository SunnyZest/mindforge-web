<script setup lang="ts">
import { MagicStick, Microphone } from '@element-plus/icons-vue'
import type { AiQuotaVO } from '@mindforge/shared'

defineProps<{
  todayText: string
  currentAiMeta: { tone: string; label: string; hint: string }
  greeting: string
  userName: string
  upcomingScheduleCount: number
  weakCount: number
  loadFailed: boolean
  loading: boolean
  retrying: boolean
  quotaWarnings: AiQuotaVO[]
}>()

const emit = defineEmits<{
  retry: []
  interviews: []
  askAgent: []
}>()
</script>

<template>
  <header v-reveal="{ duration: 500 }" class="ws-head">
    <div class="ws-head__main">
      <div class="ws-head__eyebrow">
        <span>{{ todayText }}</span>
        <span class="ws-head__sep" />
        <span
          class="ws-status"
          :class="`ws-status--${currentAiMeta.tone}`"
          :title="currentAiMeta.hint"
        >
          <span class="ws-status__dot" />
          {{ currentAiMeta.label }}
        </span>
      </div>
      <h1 class="ws-title">{{ greeting }}，{{ userName }}</h1>
      <p class="ws-subtitle">
        今天有
        <strong>{{ upcomingScheduleCount }}</strong>
        场面试安排，<strong>{{ weakCount }}</strong>
        道错题待重练。
      </p>
    </div>

    <div class="ws-head__actions">
      <button type="button" class="ws-btn ws-btn--ghost" @click="emit('interviews')">
        <el-icon><Microphone /></el-icon>
        新建面试
      </button>
      <button type="button" class="ws-btn ws-btn--primary" @click="emit('askAgent')">
        <el-icon><MagicStick /></el-icon>
        问求职助手
      </button>
    </div>
  </header>

  <div v-if="loadFailed && !loading" class="ws-alert" role="status">
    <span class="ws-alert__body">
      <b>部分数据没有加载成功</b>
      <small>下面的 0 可能不是真实数据，请重试一次。</small>
    </span>
    <button type="button" class="ws-btn ws-btn--ghost" :disabled="retrying" @click="emit('retry')">
      {{ retrying ? '重试中…' : '重新加载' }}
    </button>
  </div>

  <!-- 额度快用完才提示：正常状态下不打扰，用户不需要每天看到「还剩 148 次」 -->
  <div v-if="quotaWarnings.length" class="ws-quota" role="status">
    <span class="ws-quota__body">
      <b>今日 AI 额度即将用完</b>
      <small>
        <template v-for="(q, i) in quotaWarnings" :key="q.scene">
          <template v-if="i > 0"> · </template>
          {{ q.label }} 剩 {{ q.remaining }}/{{ q.limit }} 次
        </template>
        ，次日 0 点重置
      </small>
    </span>
  </div>
</template>