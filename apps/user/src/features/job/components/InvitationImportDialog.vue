<script setup lang="ts">
import { MagicStick } from '@element-plus/icons-vue'
import { computed, toRef, watch } from 'vue'
import type { JobVO } from '@mindforge/shared'
import { useInvitationExtract } from '../composables/useInvitationExtract'
import InvitationInputSection from './InvitationInputSection.vue'
import InvitationPreviewSection from './InvitationPreviewSection.vue'

const props = defineProps<{
  modelValue: boolean
  jobs: JobVO[]
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  imported: [count: number]
}>()

const visible = computed({
  get: () => props.modelValue,
  set: (v: boolean) => emit('update:modelValue', v),
})

const {
  step,
  sourceTab,
  text,
  picked,
  pickingFile,
  elapsed,
  stageLabel,
  warning,
  rows,
  checkedCount,
  canSubmit,
  footText,
  importing,
  reset,
  handleFileSelect,
  onExtract,
  onImport,
} = useInvitationExtract({
  jobs: toRef(props, 'jobs'),
  onImportSuccess: (count) => emit('imported', count),
  closeDialog: () => {
    visible.value = false
  },
})

watch(visible, (open) => {
  if (!open) reset()
})
</script>

<template>
  <el-dialog
    v-model="visible"
    title="导入面试邀约"
    width="min(1060px, 94vw)"
    top="6vh"
    append-to-body
    :close-on-click-modal="false"
  >
    <!-- 第一步：输入与选择文件 -->
    <InvitationInputSection
      v-if="step === 'input'"
      v-model:source-tab="sourceTab"
      v-model:text="text"
      v-model:picked="picked"
      :picking-file="pickingFile"
      @file-selected="handleFileSelect"
    />

    <!-- 第二步：识别中 -->
    <div v-else-if="step === 'extracting'" class="extracting">
      <el-icon class="extracting__icon"><MagicStick /></el-icon>
      <p class="extracting__stage">{{ stageLabel }}</p>
      <el-progress :percentage="100" :indeterminate="true" :show-text="false" :stroke-width="4" />
      <p class="extracting__hint">
        已用 {{ elapsed }} 秒，通常 10~20 秒完成。中途关掉会取消本次识别。
      </p>
    </div>

    <!-- 第三步：核对与关联 -->
    <InvitationPreviewSection
      v-else
      :rows="rows"
      :jobs="jobs"
      :warning="warning"
      :foot-text="footText"
    />

    <template #footer>
      <template v-if="step === 'preview'">
        <el-button @click="reset">重新识别</el-button>
        <el-button type="primary" :loading="importing" :disabled="!canSubmit" @click="onImport">
          导入选中 {{ checkedCount }} 条
        </el-button>
      </template>

      <template v-else-if="step === 'input'">
        <el-button @click="visible = false">取消</el-button>
        <el-button type="primary" :icon="MagicStick" :loading="pickingFile" @click="onExtract">
          开始 AI 抽取日程
        </el-button>
      </template>
    </template>
  </el-dialog>
</template>

<style scoped>
.extracting {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--mf-space-3);
  padding: var(--mf-space-8) var(--mf-space-4);
  text-align: center;
}

.extracting__icon {
  font-size: 40px;
  color: var(--mf-primary);
  animation: float 2.5s ease-in-out infinite;
}

.extracting__stage {
  margin: 0;
  font-size: var(--mf-font-md);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-primary);
}

.extracting__hint {
  margin: 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-8px); }
}
</style>
