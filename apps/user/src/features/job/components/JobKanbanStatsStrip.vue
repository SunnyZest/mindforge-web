<script setup lang="ts">
import {
  Briefcase,
  Calendar,
  ChatDotRound,
  Promotion,
  Trophy,
} from '@element-plus/icons-vue'
import type { JobKanbanStatsVO } from '@mindforge/shared'

defineProps<{
  stats: JobKanbanStatsVO
}>()
</script>

<template>
  <section class="stats-strip">
    <div class="stat-item">
      <div class="stat-item__icon stat-item__icon--blue">
        <el-icon><Briefcase /></el-icon>
      </div>
      <div class="stat-item__body">
        <span class="stat-item__label">总追踪职位</span>
        <strong class="stat-item__val">{{ stats.totalTracked }}</strong>
      </div>
    </div>

    <div class="stat-divider" />

    <div class="stat-item">
      <div class="stat-item__icon stat-item__icon--cyan">
        <el-icon><Promotion /></el-icon>
      </div>
      <div class="stat-item__body">
        <span class="stat-item__label">推进投递中</span>
        <strong class="stat-item__val">{{ stats.appliedCount }}</strong>
      </div>
    </div>

    <div class="stat-divider" />

    <div class="stat-item">
      <div class="stat-item__icon stat-item__icon--purple">
        <el-icon><ChatDotRound /></el-icon>
      </div>
      <div class="stat-item__body">
        <span class="stat-item__label">面试进行中</span>
        <strong class="stat-item__val">{{ stats.interviewingCount }}</strong>
      </div>
    </div>

    <div class="stat-divider" />

    <div class="stat-item">
      <div class="stat-item__icon stat-item__icon--green">
        <el-icon><Trophy /></el-icon>
      </div>
      <div class="stat-item__body">
        <span class="stat-item__label">已获 Offer</span>
        <strong class="stat-item__val stat-item__val--green">{{ stats.offerCount }}</strong>
      </div>
    </div>

    <div class="stat-divider" />

    <div class="stat-item">
      <div class="stat-item__icon stat-item__icon--orange">
        <el-icon><Calendar /></el-icon>
      </div>
      <div class="stat-item__body">
        <span class="stat-item__label">7天内待面日程</span>
        <strong class="stat-item__val stat-item__val--orange">
          {{ stats.upcomingScheduleCount }}
        </strong>
      </div>
    </div>
  </section>
</template>

<style scoped>
.stats-strip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--mf-space-3) var(--mf-space-5);
  background-color: var(--mf-glass-card);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-lg);
  overflow-x: auto;
}

.stat-item {
  display: flex;
  gap: var(--mf-space-3);
  align-items: center;
  min-width: 140px;
}

.stat-item__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  font-size: 18px;
  border-radius: var(--mf-radius-md);
}

.stat-item__icon--blue { background: rgba(59, 130, 246, 0.12); color: #3b82f6; }
.stat-item__icon--cyan { background: rgba(6, 182, 212, 0.12); color: #06b6d4; }
.stat-item__icon--purple { background: rgba(147, 51, 234, 0.12); color: #9333ea; }
.stat-item__icon--green { background: rgba(22, 163, 74, 0.12); color: #16a34a; }
.stat-item__icon--orange { background: rgba(249, 115, 22, 0.12); color: #f97316; }

.stat-item__body {
  display: flex;
  flex-direction: column;
}

.stat-item__label {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.stat-item__val {
  font-size: var(--mf-font-md);
  font-weight: var(--mf-weight-bold);
  color: var(--mf-text-primary);
}

.stat-item__val--green { color: #16a34a; }
.stat-item__val--orange { color: #f97316; }

.stat-divider {
  width: 1px;
  height: 28px;
  background-color: var(--mf-glass-border-soft);
  margin: 0 var(--mf-space-2);
}
</style>
