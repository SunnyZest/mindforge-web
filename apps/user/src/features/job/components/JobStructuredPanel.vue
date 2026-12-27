<script setup lang="ts">
import { computed } from 'vue'

import { formatDateTime, type StructuredJob } from '@mindforge/shared'

/**
 * 职位详情右栏：结构化结果（摘要 / 硬性技能 / 加分技能 / 职责 / 福利）。
 * 点击任一技能、职责或福利会抛出 `locate`，由页面在左侧原文里高亮定位。
 *
 * ⚠️ 后端定的默认值：JD 里没写「必须」的一律算加分项（required=false）。
 *    所以「加分项」的准确含义是「没明确说是硬性的」，不是「明确说是可选的」——
 *    文案上要留这个余地，别写成「可选」让用户误判。
 */
const props = defineProps<{
  structured: StructuredJob | null
  updatedAt: string | null
}>()

const emit = defineEmits<{
  locate: [value: string]
}>()

const hardSkills = computed(
  () => props.structured?.skills.filter((s) => s.required) ?? [],
)
const softSkills = computed(
  () => props.structured?.skills.filter((s) => !s.required) ?? [],
)
</script>

<template>
  <el-empty
    v-if="!structured"
    :image-size="80"
    description="解析后自动提取职责、技能与要求"
  />

  <div v-else class="s">
    <div v-if="structured.summary" class="s__block">
      <h3 class="s__label">这个岗位在找什么人</h3>
      <p class="s__text">{{ structured.summary }}</p>
    </div>

    <!-- 硬性要求 -->
    <div v-if="hardSkills.length" class="s__block">
      <h3 class="s__label s__label--hard">
        硬性要求
        <span class="s__count">{{ hardSkills.length }}</span>
      </h3>
      <div class="chips">
        <button
          v-for="sk in hardSkills"
          :key="sk.name"
          type="button"
          class="chip chip--hard"
          @click="emit('locate', sk.name)"
        >
          {{ sk.name }}
          <span v-if="sk.requiredLevel" class="chip__extra">{{ sk.requiredLevel }}</span>
        </button>
      </div>
    </div>

    <!-- 加分项 -->
    <div v-if="softSkills.length" class="s__block">
      <h3 class="s__label">
        加分项
        <span class="s__count">{{ softSkills.length }}</span>
      </h3>
      <!-- ⚠️ 措辞留余地：后端的规则是「没写必须就算 false」，
           所以这里是「没明确说是硬性的」，不等于「明确说了可选」 -->
      <p class="s__hint">职位描述里没明确写「必须」的，都归到这里。</p>
      <div class="chips">
        <button
          v-for="sk in softSkills"
          :key="sk.name"
          type="button"
          class="chip"
          @click="emit('locate', sk.name)"
        >
          {{ sk.name }}
          <span v-if="sk.requiredLevel" class="chip__extra">{{ sk.requiredLevel }}</span>
        </button>
      </div>
    </div>

    <!-- 岗位职责 -->
    <div v-if="structured.responsibilities.length" class="s__block">
      <h3 class="s__label">
        岗位职责
        <span class="s__count">{{ structured.responsibilities.length }}</span>
      </h3>
      <ul class="resp">
        <li v-for="(r, i) in structured.responsibilities" :key="i">
          <button type="button" class="resp__btn" @click="emit('locate', r)">{{ r }}</button>
        </li>
      </ul>
    </div>

    <!-- 福利 -->
    <div v-if="structured.benefits.length" class="s__block">
      <h3 class="s__label">福利待遇</h3>
      <div class="chips">
        <button
          v-for="b in structured.benefits"
          :key="b"
          type="button"
          class="chip chip--plain"
          @click="emit('locate', b)"
        >
          {{ b }}
        </button>
      </div>
    </div>

    <p class="s__time">最后更新 {{ formatDateTime(updatedAt) }}</p>
  </div>
</template>

<style scoped>
.s {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-5);
}

.s__block {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-2);
}

.s__label {
  display: flex;
  gap: var(--mf-space-2);
  align-items: baseline;
  margin: 0;
  font-size: var(--mf-font-xs);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-tertiary);
  letter-spacing: 0.04em;
}

/* 硬性要求给个颜色 —— 这是用户最该先看的一组 */
.s__label--hard {
  color: var(--mf-danger-text);
}

.s__count {
  padding: 0 var(--mf-space-2);
  background-color: var(--mf-bg-subtle);
  border-radius: var(--mf-radius-pill);
}

.s__hint {
  margin: 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.s__text {
  margin: 0;
  font-size: var(--mf-font-sm);
  line-height: 1.7;
  color: var(--mf-text-secondary);
}

.s__time {
  margin: 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-2);
}

.chip {
  display: inline-flex;
  gap: var(--mf-space-1);
  align-items: center;
  padding: 2px var(--mf-space-3);
  font-size: var(--mf-font-xs);
  color: var(--mf-primary-text);
  cursor: pointer;
  background-color: var(--mf-primary-subtle);
  border: none;
  border-radius: var(--mf-radius-pill);
  transition: filter var(--mf-duration-fast) var(--mf-ease-out);
}

.chip:hover {
  filter: brightness(0.96);
}

.chip:focus-visible {
  outline: 2px solid var(--mf-primary);
  outline-offset: 2px;
}

/* 硬性要求用危险色 —— 和「加分项」的蓝色一眼分得开 */
.chip--hard {
  color: var(--mf-danger-text);
  background-color: var(--mf-danger-subtle);
}

.chip--plain {
  color: var(--mf-text-secondary);
  background-color: var(--mf-bg-subtle);
}

.chip__extra {
  color: var(--mf-text-tertiary);
}

/* ---------- 职责 ---------- */
.resp {
  margin: 0;
  padding: 0;
  list-style: none;
}

.resp li {
  display: flex;
  gap: var(--mf-space-2);
  padding: var(--mf-space-2) 0;
  border-bottom: 1px solid var(--mf-glass-border-soft);
}

.resp li:last-child {
  border-bottom: none;
}

.resp li::before {
  flex: none;
  color: var(--mf-text-tertiary);
  content: '·';
}

.resp__btn {
  padding: 0;
  font-size: var(--mf-font-sm);
  line-height: 1.7;
  color: var(--mf-text-secondary);
  text-align: left;
  cursor: pointer;
  background: none;
  border: none;
}

.resp__btn:hover {
  color: var(--mf-primary-text);
}

.resp__btn:focus-visible {
  outline: 2px solid var(--mf-primary);
  outline-offset: 2px;
  border-radius: 4px;
}
</style>
