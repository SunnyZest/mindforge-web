<script setup lang="ts">
import type { StructuredResume } from '@mindforge/shared'

withDefaults(
  defineProps<{
    form: StructuredResume
    resumeTitle: string
    skillsText: string
    zoomLevel?: number
  }>(),
  {
    zoomLevel: 1,
  },
)
</script>

<template>
  <div class="studio__preview">
    <div
      class="a4-sheet"
      :style="{
        transform: zoomLevel !== 1 ? `scale(${zoomLevel})` : undefined,
        transformOrigin: 'top center',
      }"
    >
      <header class="a4-head">
        <h2 class="a4-name">{{ form.name || resumeTitle || '姓名' }}</h2>
        <p class="a4-meta">
          {{
            [
              form.targetPosition ? `意向：${form.targetPosition}` : '',
              form.phone,
              form.email,
              form.location,
              form.yearsOfExperience !== null && form.yearsOfExperience !== undefined
                ? `${form.yearsOfExperience}年经验`
                : '',
            ]
              .filter(Boolean)
              .join(' · ')
          }}
        </p>
      </header>

      <section v-if="form.summary" class="a4-sec">
        <h3 class="a4-sec__title">个人总结</h3>
        <p class="a4-text">{{ form.summary }}</p>
      </section>

      <section v-if="skillsText.trim()" class="a4-sec">
        <h3 class="a4-sec__title">专业技能</h3>
        <p class="a4-text">{{ skillsText }}</p>
      </section>

      <section v-if="form.workExperience.length" class="a4-sec">
        <h3 class="a4-sec__title">工作经历</h3>
        <div v-for="(w, idx) in form.workExperience" :key="idx" class="a4-item">
          <div class="a4-item__head">
            <strong>{{ w.company }}{{ w.position ? ` · ${w.position}` : '' }}</strong>
            <span>{{ w.startDate }} ~ {{ w.endDate || '至今' }}</span>
          </div>
          <p v-if="w.description" class="a4-text">{{ w.description }}</p>
        </div>
      </section>

      <section v-if="form.projects.length" class="a4-sec">
        <h3 class="a4-sec__title">项目经历</h3>
        <div v-for="(p, idx) in form.projects" :key="idx" class="a4-item">
          <div class="a4-item__head">
            <strong>{{ p.name }}{{ p.role ? ` · ${p.role}` : '' }}</strong>
            <span v-if="p.techStack?.length">{{ p.techStack.join(' / ') }}</span>
          </div>
          <p v-if="p.description" class="a4-text">{{ p.description }}</p>
        </div>
      </section>

      <section v-if="form.education.length" class="a4-sec">
        <h3 class="a4-sec__title">教育经历</h3>
        <div v-for="(e, idx) in form.education" :key="idx" class="a4-item">
          <div class="a4-item__head">
            <strong>{{ e.school }} · {{ [e.major, e.degree].filter(Boolean).join(' · ') }}</strong>
            <span>{{ e.startYear ?? '' }}{{ e.endYear ? ` ~ ${e.endYear}` : '' }}</span>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.studio__preview {
  padding: var(--mf-space-4);
  overflow-y: auto;
  background-color: var(--mf-bg-subtle);
  border-radius: var(--mf-radius-lg);
}

.a4-sheet {
  min-height: 100%;
  padding: 28px 32px;
  color: #1f2329;
  background: #ffffff;
  border-radius: 6px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  transition: transform var(--mf-duration-fast) var(--mf-ease-out);
}

.a4-head {
  padding-bottom: 10px;
  margin-bottom: 12px;
  border-bottom: 2px solid #1f2329;
}

.a4-name {
  margin: 0 0 4px;
  font-size: 20px;
  font-weight: 700;
  color: #111827;
}

.a4-meta {
  margin: 0;
  font-size: 12px;
  color: #4b5563;
}

.a4-sec {
  margin-bottom: 12px;
}

.a4-sec__title {
  padding-bottom: 3px;
  margin: 0 0 6px;
  font-size: 13px;
  font-weight: 700;
  color: #111827;
  border-bottom: 1px solid #e5e7eb;
}

.a4-item {
  margin-bottom: 8px;
}

.a4-item__head {
  display: flex;
  justify-content: space-between;
  margin-bottom: 2px;
  font-size: 12.5px;
  color: #111827;
}

.a4-text {
  margin: 0;
  font-size: 12px;
  line-height: 1.6;
  color: #374151;
  white-space: pre-wrap;
}
</style>
