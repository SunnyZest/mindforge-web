<script setup lang="ts">
import { Delete, Plus } from '@element-plus/icons-vue'

import { formatDateTime, type ConversationVO } from '@mindforge/shared'

defineProps<{
  conversations: ConversationVO[]
  activeId: string
  loading: boolean
}>()

const emit = defineEmits<{
  (e: 'select', id: string): void
  (e: 'new'): void
  (e: 'remove', c: ConversationVO): void
}>()
</script>

<template>
  <aside class="side">
    <div class="side__head">
      <span class="side__title">对话</span>
      <el-button size="small" type="primary" :icon="Plus" @click="emit('new')">新建</el-button>
    </div>

    <div v-loading="loading" class="side__list">
      <div
        v-for="c in conversations"
        :key="c.conversationId"
        class="conv"
        :class="{ 'conv--on': c.conversationId === activeId }"
        @click="emit('select', c.conversationId)"
      >
        <div class="conv__main">
          <span class="conv__title">{{ c.title }}</span>
          <span class="conv__meta">
            {{ c.knowledgeBaseId ? '我的资料 + 官方智库' : '通用顾问' }} · {{ c.messageCount ?? 0 }} 条 · {{ formatDateTime(c.updatedAt) }}
          </span>
        </div>
        <el-button
          class="conv__del"
          size="small"
          text
          type="danger"
          :icon="Delete"
          @click.stop="emit('remove', c)"
        />
      </div>

      <el-empty
        v-if="!loading && !conversations.length"
        :image-size="60"
        description="还没有对话"
      >
        <el-button size="small" type="primary" @click="emit('new')">新建对话</el-button>
      </el-empty>
    </div>
  </aside>
</template>

<style scoped>
.side {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-3);
  padding: var(--mf-space-4);
  overflow: hidden;
  background-color: var(--mf-glass-card);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-xl);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.03);
}

.side__head {
  display: flex;
  gap: var(--mf-space-2);
  align-items: center;
  justify-content: space-between;
}

.side__title {
  font-size: var(--mf-font-sm);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-secondary);
}

.side__list {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--mf-space-1);
  min-height: 80px;
  overflow-y: auto;
}

.conv {
  display: flex;
  gap: var(--mf-space-2);
  align-items: center;
  padding: var(--mf-space-2) var(--mf-space-3);
  cursor: pointer;
  border-radius: var(--mf-radius-md);
  transition: background-color var(--mf-duration-fast) var(--mf-ease-out);
}

.conv:hover {
  background-color: var(--mf-glass-tint-strong);
}

.conv--on {
  background-color: var(--mf-primary-subtle);
}

.conv__main {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.conv__title {
  overflow: hidden;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-primary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.conv__meta {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.conv__del {
  opacity: 0;
  transition: opacity var(--mf-duration-fast) var(--mf-ease-out);
}

.conv:hover .conv__del,
.conv__del:focus-visible {
  opacity: 1;
}

@media (width <= 800px) {
  .side {
    max-height: 200px;
  }
}
</style>
