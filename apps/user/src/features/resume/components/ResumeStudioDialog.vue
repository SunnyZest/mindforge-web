<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import {
  BizError,
  type ResumeDetailVO,
} from '@mindforge/shared'

import { resumeApi } from '@/api/resume'
import { useResumeExport } from '../composables/useResumeExport'
import { useResumeStudioForm } from '../composables/useResumeStudioForm'
import StudioA4Preview from './StudioA4Preview.vue'
import StudioFormEditor from './StudioFormEditor.vue'
import StudioToolbar from './StudioToolbar.vue'

const props = defineProps<{
  modelValue: boolean
  detail: ResumeDetailVO | null
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  saved: [updated: ResumeDetailVO]
}>()

const visible = computed({
  get: () => props.modelValue,
  set: (v: boolean) => emit('update:modelValue', v),
})

const saving = ref(false)
const activeTab = ref<'basic' | 'work' | 'projects' | 'edu' | 'raw'>('basic')

const {
  exporting,
  zoomLevel,
  initSnapshot,
  markSaved,
  zoomIn,
  zoomOut,
  resetZoom,
  exportPdf,
  printResume,
} = useResumeExport()

const {
  resumeTitle,
  rawContent,
  form,
  skillsText,
  certsText,
  initFromDetail,
  syncSkillsAndCerts,
  addWork,
  removeWork,
  addProject,
  removeProject,
  addEdu,
  removeEdu,
  syncStructuredToRaw,
} = useResumeStudioForm()

watch(
  () => [props.modelValue, props.detail] as const,
  ([open, d]) => {
    if (open && d) {
      initFromDetail(d, (t, f) => initSnapshot(t, f))
    }
  },
  { immediate: true },
)

/** 保存修改到简历库 */
async function onSave(): Promise<boolean> {
  if (!props.detail) return false
  syncSkillsAndCerts()
  saving.value = true
  try {
    const updated = await resumeApi.update(props.detail.id, {
      name: resumeTitle.value.trim() || props.detail.name,
      targetPosition: form.value.targetPosition || undefined,
      summary: form.value.summary || undefined,
      rawContent: rawContent.value,
      structuredJson: form.value,
    })
    markSaved(resumeTitle.value, form.value)
    ElMessage.success('简历精修内容已保存')
    emit('saved', updated)
    return true
  } catch (e) {
    ElMessage.error(e instanceof BizError ? e.message : '保存简历失败')
    return false
  } finally {
    saving.value = false
  }
}

async function handleExport(): Promise<void> {
  if (!props.detail) return
  syncSkillsAndCerts()
  await exportPdf({
    resumeId: props.detail.id,
    title: resumeTitle.value,
    form: form.value,
    beforeExportSave: onSave,
  })
}

function handlePrint(): void {
  syncSkillsAndCerts()
  printResume({
    title: resumeTitle.value,
    form: form.value,
  })
}
</script>

<template>
  <el-dialog
    v-model="visible"
    title="简历在线精修与高清 A4 PDF 导出"
    width="min(1180px, 92vw)"
    top="4vh"
    :close-on-click-modal="false"
  >
    <div class="studio">
      <!-- 左栏：结构化编辑表单子组件 -->
      <StudioFormEditor
        v-model:active-tab="activeTab"
        v-model:resume-title="resumeTitle"
        v-model:form="form"
        v-model:skills-text="skillsText"
        v-model:certs-text="certsText"
        v-model:raw-content="rawContent"
        @sync-skills-and-certs="syncSkillsAndCerts"
        @sync-structured-to-raw="syncStructuredToRaw"
        @add-work="addWork"
        @remove-work="removeWork"
        @add-project="addProject"
        @remove-project="removeProject"
        @add-edu="addEdu"
        @remove-edu="removeEdu"
      />

      <!-- 右栏：实时 A4 简历排版预览子组件 -->
      <StudioA4Preview
        :form="form"
        :resume-title="resumeTitle"
        :skills-text="skillsText"
        :zoom-level="zoomLevel"
      />
    </div>

    <template #footer>
      <StudioToolbar
        :saving="saving"
        :exporting="exporting"
        :zoom-level="zoomLevel"
        @close="visible = false"
        @print="handlePrint"
        @export="handleExport"
        @save="onSave"
        @zoom-in="zoomIn"
        @zoom-out="zoomOut"
        @reset-zoom="resetZoom"
      />
    </template>
  </el-dialog>
</template>

<style scoped>
.studio {
  display: grid;
  grid-template-columns: 1.05fr 0.95fr;
  gap: var(--mf-space-5);
  height: 70vh;
}

@media (max-width: 960px) {
  .studio {
    grid-template-columns: 1fr;
    height: auto;
  }
}
</style>
