<script setup lang="ts">
import { ChatDotRound, Upload } from '@element-plus/icons-vue'

const emit = defineEmits<{
  chat: []
  upload: []
}>()
</script>

<template>
  <section v-reveal="{ duration: 520 }" class="start" aria-label="开始方式">
    <div class="start__head">
      <h2 class="start__title">从哪开始？</h2>
      <p class="start__sub">
        还没有简历也没关系：先和助手聊几分钟，把第一版拼出来；手上有文件就直接上传。
      </p>
    </div>

    <div class="start__paths">
      <button type="button" class="start__path start__path--primary" @click="emit('chat')">
        <span class="start__ico"><el-icon><ChatDotRound /></el-icon></span>
        <span class="start__body">
          <span class="start__name">先聊 5 分钟，拼出第一版简历</span>
          <span class="start__desc">不用传文件。告诉助手目标岗位和经历，它来整理结构和措辞。</span>
        </span>
        <span class="start__go">开始对话 →</span>
      </button>

      <button type="button" class="start__path" @click="emit('upload')">
        <span class="start__ico"><el-icon><Upload /></el-icon></span>
        <span class="start__body">
          <span class="start__name">上传简历（PDF / DOCX）</span>
          <span class="start__desc">已经有简历，想直接解析、按目标岗位精修。</span>
        </span>
        <span class="start__go">上传简历 →</span>
      </button>
    </div>
  </section>
</template>

<style scoped>
.start {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: clamp(20px, 2vw, 28px);
  background:
    linear-gradient(120deg, var(--mf-primary-subtle), transparent 46%),
    color-mix(in srgb, var(--mf-bg-surface) 54%, transparent);
  border: 1px solid var(--mf-border-soft);
  border-radius: var(--mf-radius-lg);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 4%);
}

.start__head {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.start__title {
  margin: 0;
  font-size: 17px;
  font-weight: var(--mf-weight-semibold);
  color: var(--mf-text-primary);
}

.start__sub {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.6;
  color: var(--mf-text-secondary);
}

.start__paths {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--mf-space-3);
}

.start__path {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 14px 16px;
  font-family: inherit;
  color: var(--mf-text-primary);
  text-align: left;
  cursor: pointer;
  background: var(--mf-glass-card);
  border: 1px solid var(--mf-border);
  border-radius: var(--mf-radius-md);
  transition:
    border-color var(--mf-duration-fast) var(--mf-ease-out),
    background-color var(--mf-duration-fast) var(--mf-ease-out),
    transform var(--mf-duration-fast) var(--mf-ease-out);
}

.start__path:hover {
  border-color: color-mix(in srgb, var(--mf-primary) 45%, transparent);
  transform: translateY(-1px);
}

.start__path--primary {
  background:
    linear-gradient(180deg, var(--mf-primary-subtle), transparent 70%),
    var(--mf-glass-card);
  border-color: color-mix(in srgb, var(--mf-primary) 38%, transparent);
}

.start__ico {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  font-size: 16px;
  color: var(--mf-primary-text);
  background: var(--mf-primary-subtle);
  border-radius: var(--mf-radius-md);
}

.start__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.start__name {
  font-size: 13.5px;
  font-weight: var(--mf-weight-semibold);
}

.start__desc {
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--mf-text-tertiary);
}

.start__go {
  flex: none;
  font-size: 12.5px;
  font-weight: var(--mf-weight-medium);
  color: var(--mf-primary-text);
  white-space: nowrap;
}

@media (width <= 760px) {
  .start__paths {
    grid-template-columns: 1fr;
  }

  .start__go {
    display: none;
  }
}
</style>
