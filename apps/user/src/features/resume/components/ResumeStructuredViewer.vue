<script setup lang="ts">
import type { StructuredResume } from '@mindforge/shared'

defineProps<{
  structuredJson: StructuredResume | null | undefined
  summary?: string | null
}>()

const emit = defineEmits<{
  (e: 'locate', value: string | null | undefined): void
}>()
</script>

<template>
  <section v-reveal="{ delay: 60, duration: 420 }" class="pane">
    <h2 class="pane__title">
      结构化结果
      <span v-if="!structuredJson" class="pane__hint">（还没解析）</span>
    </h2>

    <el-empty
      v-if="!structuredJson"
      :image-size="80"
      description="点上面的「解析」，AI 会读出你的经历、技能和项目"
    />

    <div v-else class="s">
      <!-- 摘要 -->
      <div v-if="summary || structuredJson.summary" class="s__block">
        <h3 class="s__label">一句话概括</h3>
        <p class="s__text">{{ summary || structuredJson.summary }}</p>
      </div>

      <!-- 基本信息 -->
      <div class="s__block">
        <h3 class="s__label">基本信息</h3>
        <div class="s__rows">
          <span v-if="structuredJson.name" class="s__row">
            <em>姓名</em>
            <button type="button" class="s__val" @click="emit('locate', structuredJson.name)">
              {{ structuredJson.name }}
            </button>
          </span>
          <span v-if="structuredJson.yearsOfExperience" class="s__row">
            <em>经验</em>{{ structuredJson.yearsOfExperience }} 年
          </span>
          <span v-if="structuredJson.location" class="s__row">
            <em>城市</em>
            <button
              type="button"
              class="s__val"
              @click="emit('locate', structuredJson.location)"
            >
              {{ structuredJson.location }}
            </button>
          </span>
          <span v-if="structuredJson.email" class="s__row">
            <em>邮箱</em>{{ structuredJson.email }}
          </span>
          <span v-if="structuredJson.phone" class="s__row">
            <em>电话</em>{{ structuredJson.phone }}
          </span>
        </div>
      </div>

      <!-- 技能 —— 点一个就在原文里高亮出来，这是「对照」最直观的地方 -->
      <div v-if="structuredJson.skills.length" class="s__block">
        <h3 class="s__label">
          技能
          <span class="s__count">{{ structuredJson.skills.length }}</span>
        </h3>
        <div class="chips">
          <button
            v-for="sk in structuredJson.skills"
            :key="sk.name"
            type="button"
            class="chip"
            @click="emit('locate', sk.name)"
          >
            {{ sk.name }}
            <span v-if="sk.years" class="chip__extra">{{ sk.years }}年</span>
          </button>
        </div>
      </div>

      <!-- 工作经历 -->
      <div v-if="structuredJson.workExperience.length" class="s__block">
        <h3 class="s__label">工作经历</h3>
        <div v-for="(w, i) in structuredJson.workExperience" :key="i" class="entry">
          <div class="entry__head">
            <button type="button" class="entry__title" @click="emit('locate', w.company)">
              {{ w.company }}
            </button>
            <span class="entry__period">{{ w.startDate }} ~ {{ w.endDate || '至今' }}</span>
          </div>
          <p v-if="w.position" class="entry__sub">{{ w.position }}</p>
          <p v-if="w.description" class="entry__desc">{{ w.description }}</p>
        </div>
      </div>

      <!-- 项目 -->
      <div v-if="structuredJson.projects.length" class="s__block">
        <h3 class="s__label">项目经历</h3>
        <div v-for="(p, i) in structuredJson.projects" :key="i" class="entry">
          <div class="entry__head">
            <button type="button" class="entry__title" @click="emit('locate', p.name)">
              {{ p.name }}
            </button>
            <span v-if="p.role" class="entry__period">{{ p.role }}</span>
          </div>
          <div v-if="p.techStack.length" class="chips chips--sm">
            <button
              v-for="t in p.techStack"
              :key="t"
              type="button"
              class="chip chip--plain"
              @click="emit('locate', t)"
            >
              {{ t }}
            </button>
          </div>
          <p v-if="p.description" class="entry__desc">{{ p.description }}</p>
        </div>
      </div>

      <!-- 教育 -->
      <div v-if="structuredJson.education.length" class="s__block">
        <h3 class="s__label">教育经历</h3>
        <div v-for="(e, i) in structuredJson.education" :key="i" class="entry">
          <div class="entry__head">
            <button type="button" class="entry__title" @click="emit('locate', e.school)">
              {{ e.school }}
            </button>
            <span class="entry__period">
              {{ e.startYear ?? '' }}{{ e.endYear ? ' ~ ' + e.endYear : '' }}
            </span>
          </div>
          <p v-if="e.major || e.degree" class="entry__sub">
            {{ [e.major, e.degree].filter(Boolean).join(' · ') }}
          </p>
        </div>
      </div>

      <!-- 证书 -->
      <div v-if="structuredJson.certificates.length" class="s__block">
        <h3 class="s__label">证书 / 奖项</h3>
        <div class="chips">
          <button
            v-for="c in structuredJson.certificates"
            :key="c"
            type="button"
            class="chip"
            @click="emit('locate', c)"
          >
            {{ c }}
          </button>
        </div>
      </div>

      <!-- 自我评价 -->
      <div v-if="structuredJson.selfEvaluation" class="s__block">
        <h3 class="s__label">自我评价</h3>
        <p class="s__text">{{ structuredJson.selfEvaluation }}</p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.pane {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-4);
  padding: var(--mf-space-6);
  background-color: var(--mf-glass-card);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-xl);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.03);
}

.pane__title {
  display: flex;
  gap: var(--mf-space-2);
  align-items: baseline;
  margin: 0;
  font-size: var(--mf-font-sm);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-secondary);
}

.pane__hint {
  font-size: var(--mf-font-xs);
  font-weight: 400;
  color: var(--mf-text-tertiary);
}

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

.s__count {
  padding: 0 var(--mf-space-2);
  background-color: var(--mf-bg-subtle);
  border-radius: var(--mf-radius-pill);
}

.s__text {
  margin: 0;
  font-size: var(--mf-font-sm);
  line-height: 1.7;
  color: var(--mf-text-secondary);
}

.s__rows {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-4);
}

.s__row {
  display: inline-flex;
  gap: var(--mf-space-2);
  align-items: baseline;
  font-size: var(--mf-font-sm);
}

.s__row em {
  font-style: normal;
  color: var(--mf-text-tertiary);
}

.s__val {
  padding: 0;
  font: inherit;
  color: var(--mf-primary-text);
  cursor: pointer;
  background: none;
  border: none;
}

.s__val:hover {
  text-decoration: underline;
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

.chip--plain {
  color: var(--mf-text-secondary);
  background-color: var(--mf-bg-subtle);
}

.chip__extra {
  color: var(--mf-text-tertiary);
}

.chips--sm {
  margin: var(--mf-space-1) 0;
}

.entry {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-bottom: var(--mf-space-3);
  border-bottom: 1px solid var(--mf-glass-border-soft);
}

.entry:last-child {
  padding-bottom: 0;
  border-bottom: none;
}

.entry__head {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-3);
  align-items: baseline;
  justify-content: space-between;
}

.entry__title {
  padding: 0;
  font-size: var(--mf-font-sm);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-primary);
  text-align: left;
  cursor: pointer;
  background: none;
  border: none;
}

.entry__title:hover {
  color: var(--mf-primary-text);
}

.entry__title:focus-visible {
  outline: 2px solid var(--mf-primary);
  outline-offset: 2px;
  border-radius: 4px;
}

.entry__period {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.entry__sub {
  margin: 0;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
}

.entry__desc {
  margin: var(--mf-space-1) 0 0;
  font-size: var(--mf-font-sm);
  line-height: 1.7;
  color: var(--mf-text-secondary);
}
</style>
