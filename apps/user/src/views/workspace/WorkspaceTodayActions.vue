<script setup lang="ts">
import {
  ArrowRight,
  Briefcase,
  Calendar,
  Document,
  MagicStick,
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
    key: 'chat',
    icon: MagicStick,
    title: '先和助手聊出第一版简历',
    path: '/chat?agent=1',
    permission: 'app:rag:search',
  },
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
      title: `准备 ${s.upcomingScheduleCount} 场临近面试`,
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
      title: '添加第一个目标职位',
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
      title: '完成第一场模拟面试',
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
      title: '补充一个 Offer 做对比',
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
      <div class="today__title-group">
        <h2 class="today__title">今日行动</h2>
        <span v-if="actions.length && !loading" class="today__count">
          {{ actions.length }}
        </span>
      </div>
      <span class="today__hint">按优先级排序</span>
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

      <p v-if="!actions.length" class="today__empty">暂时没有待办，今天可以放松一下。</p>
    </div>
  </section>
</template>

<style scoped>
.today {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.today__head {
  display: flex;
  gap: var(--mf-space-3);
  align-items: baseline;
  justify-content: space-between;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--mf-border);
}

.today__title-group {
  display: flex;
  gap: 8px;
  align-items: baseline;
}

.today__title {
  margin: 0;
  font-size: 17px;
  font-weight: var(--mf-weight-semibold);
  color: var(--mf-text-primary);
}

.today__count {
  font-size: 13.5px;
  font-weight: var(--mf-weight-semibold);
  color: var(--mf-accent-text);
}

.today__hint {
  flex: none;
  font-size: 13px;
  color: var(--mf-text-secondary);
}

.today__list {
  display: flex;
  flex-direction: column;
}

.today__item {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 18px 8px;
  text-align: left;
  background: transparent;
  border: none;
  border-bottom: 1px solid var(--mf-border-soft);
  cursor: pointer;
  transition: background-color var(--mf-duration-fast) var(--mf-ease-out);
}

.today__item:last-of-type {
  border-bottom: none;
}

.today__item:hover {
  background: color-mix(in srgb, var(--mf-accent) 6%, transparent);
}

.today__icon {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  font-size: 16px;
  color: var(--mf-accent-text);
  background: var(--mf-accent-subtle);
  border-radius: var(--mf-radius-sm);
}

.today__item-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 14.5px;
  font-weight: var(--mf-weight-normal);
  color: var(--mf-text-primary);
  white-space: nowrap;
  text-overflow: ellipsis;
}

.today__arrow {
  flex-shrink: 0;
  color: var(--mf-text-tertiary);
  opacity: 0;
  transition:
    opacity var(--mf-duration-fast) var(--mf-ease-out),
    transform var(--mf-duration-fast) var(--mf-ease-out);
}

.today__item:hover .today__arrow {
  color: var(--mf-accent-text);
  opacity: 1;
  transform: translateX(2px);
}

.today__empty {
  margin: 0;
  padding: 18px 8px;
  font-size: 14px;
  color: var(--mf-text-secondary);
}

.today__skeleton {
  display: flex;
  flex-direction: column;
  padding-top: 4px;
}

.today__line {
  height: 54px;
  border-bottom: 1px solid var(--mf-border-soft);
  background: linear-gradient(
    90deg,
    transparent,
    color-mix(in srgb, var(--mf-text-primary) 4%, transparent),
    transparent
  );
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
