<script setup lang="ts">
import {
  ArrowRight,
  Briefcase,
  Calendar,
  Document,
  Microphone,
  Notebook,
  Trophy,
} from '@element-plus/icons-vue'
import { computed, type Component } from 'vue'
import { useRouter } from 'vue-router'

import type { Permission } from '@mindforge/shared'

import { useAuthStore } from '@/stores/auth'

interface WorkspaceStats {
  resumeCount: number
  totalTracked: number
  appliedCount: number
  interviewingCount: number
  offerCount: number
  upcomingScheduleCount: number
  totalAnswered: number
  weakCount: number
  masteredCount: number
  averageScore: number | null
}

interface ActionItem {
  key: string
  icon: Component
  title: string
  path: string
  permission: Permission
}

const props = defineProps<{
  stats: WorkspaceStats
  loading?: boolean
}>()

const router = useRouter()
const auth = useAuthStore()

/** 完全冷启动：没有简历、职位、面试、Offer */
const isColdStart = computed(
  () =>
    props.stats.resumeCount === 0 &&
    props.stats.totalTracked === 0 &&
    props.stats.totalAnswered === 0 &&
    props.stats.offerCount === 0,
)

const coldStartActions: ActionItem[] = [
  {
    key: 'resume',
    icon: Document,
    title: '上传第一份简历',
    path: '/resumes',
    permission: 'app:resume:read',
  },
  {
    key: 'job',
    icon: Briefcase,
    title: '添加想投的职位',
    path: '/jobs',
    permission: 'app:job:read',
  },
  {
    key: 'interview',
    icon: Microphone,
    title: '练一场模拟面试',
    path: '/interviews',
    permission: 'app:interview:read',
  },
]

const progressActions = computed<ActionItem[]>(() => {
  const s = props.stats
  const items: ActionItem[] = []

  if (s.upcomingScheduleCount > 0) {
    items.push({
      key: 'schedule',
      icon: Calendar,
      title: `有 ${s.upcomingScheduleCount} 场面试临近`,
      path: '/jobs?view=calendar',
      permission: 'app:job:read',
    })
  }
  if (s.weakCount > 0) {
    items.push({
      key: 'mistakes',
      icon: Notebook,
      title: `重练 ${s.weakCount} 道错题`,
      path: '/interviews?view=mistakes',
      permission: 'app:interview:read',
    })
  }
  if (s.totalTracked === 0) {
    items.push({
      key: 'job',
      icon: Briefcase,
      title: '添加想投的职位',
      path: '/jobs',
      permission: 'app:job:read',
    })
  } else if (s.appliedCount === 0) {
    items.push({
      key: 'apply',
      icon: Briefcase,
      title: `推进 ${s.totalTracked} 个职位的投递`,
      path: '/jobs?view=kanban',
      permission: 'app:job:read',
    })
  }
  if (s.totalAnswered === 0) {
    items.push({
      key: 'interview',
      icon: Microphone,
      title: '练一场模拟面试',
      path: '/interviews',
      permission: 'app:interview:read',
    })
  }
  if (s.offerCount >= 2) {
    items.push({
      key: 'offer',
      icon: Trophy,
      title: `对比 ${s.offerCount} 个 Offer`,
      path: '/offers',
      permission: 'app:offer:read',
    })
  } else if (s.offerCount === 1) {
    items.push({
      key: 'offer',
      icon: Trophy,
      title: '再录一家 Offer 做对比',
      path: '/offers',
      permission: 'app:offer:read',
    })
  }

  return items
})

const actions = computed<ActionItem[]>(() => {
  const source = isColdStart.value ? coldStartActions : progressActions.value
  return source.filter((a) => auth.can(a.permission)).slice(0, 3)
})

function go(path: string): void {
  void router.push(path)
}
</script>

<template>
  <section class="today">
    <header class="today__head">
      <span class="today__title">今日行动</span>
    </header>

    <div v-if="loading" class="today__skeleton">
      <div v-for="i in 3" :key="i" class="today__line" />
    </div>

    <div v-else class="today__list">
      <button
        v-for="a in actions"
        :key="a.key"
        type="button"
        class="today__item"
        @click="go(a.path)"
      >
        <span class="today__icon">
          <el-icon><component :is="a.icon" /></el-icon>
        </span>
        <span class="today__item-title">{{ a.title }}</span>
        <el-icon class="today__arrow"><ArrowRight /></el-icon>
      </button>

      <p v-if="!actions.length" class="today__empty">暂时没有待办。</p>
    </div>
  </section>
</template>

<style scoped>
.today {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-1);
  padding: 10px 0 0;
  border-top: 1px solid var(--mf-border-soft);
}

.today__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 0 2px;
}

.today__title {
  font-size: var(--mf-font-xs);
  font-weight: var(--mf-weight-medium);
  letter-spacing: 0.06em;
  color: var(--mf-text-tertiary);
}

.today__list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.today__item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 11px 10px;
  text-align: left;
  background: transparent;
  border: none;
  border-radius: var(--mf-radius-md);
  cursor: pointer;
  transition: background-color 0.18s ease;
}

.today__item:hover {
  background: color-mix(in srgb, var(--mf-text-primary) 5%, transparent);
}

.today__icon {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  color: var(--mf-primary);
}

.today__item-title {
  flex: 1;
  min-width: 0;
  font-size: 13.5px;
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-primary);
}

.today__arrow {
  flex-shrink: 0;
  color: var(--mf-text-tertiary);
}

.today__empty {
  margin: 0;
  padding: var(--mf-space-3) 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.today__skeleton {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.today__line {
  height: 48px;
  background: var(--mf-glass-subtle);
  border-radius: var(--mf-radius-md);
  animation: today-pulse 1.4s ease-in-out infinite;
}

@keyframes today-pulse {
  0%,
  100% {
    opacity: 0.55;
  }
  50% {
    opacity: 1;
  }
}
</style>
