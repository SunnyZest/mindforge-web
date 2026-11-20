<script setup lang="ts">
import { ref } from 'vue'
import { Document, UploadFilled } from '@element-plus/icons-vue'
import { INVITATION_FILE_TYPES } from '@mindforge/shared'
import type { PickedFile } from '../composables/useInvitationExtract'

const sourceTab = defineModel<'text' | 'file'>('sourceTab', { required: true })
const text = defineModel<string>('text', { required: true })
const picked = defineModel<PickedFile | null>('picked', { required: true })

defineProps<{
  pickingFile: boolean
}>()

const emit = defineEmits<{
  fileSelected: [file: File]
}>()

const fileInputRef = ref<HTMLInputElement>()

function pickFile(): void {
  fileInputRef.value?.click()
}

function onFileChange(event: Event): void {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (file) {
    emit('fileSelected', file)
  }
}
</script>

<template>
  <div class="input-pane">
    <el-radio-group v-model="sourceTab" class="tab-group">
      <el-radio-button value="text">粘贴邮件 / 沟通内容</el-radio-button>
      <el-radio-button value="file">上传文件 / 截图（OCR）</el-radio-button>
    </el-radio-group>

    <!-- 文本输入 -->
    <div v-if="sourceTab === 'text'" class="text-box">
      <el-input
        v-model="text"
        type="textarea"
        :rows="10"
        maxlength="20000"
        show-word-limit
        placeholder="把面试邮件或聊天记录完整粘贴到这里（包含公司、岗位、面试轮次、时间、地点/会议号）..."
      />
      <p class="tip">
        提示：内容越完整识别越准。若缺少年份，AI 会按距今最近的一个未来时间推算。
      </p>
    </div>

    <!-- 文件/截图选择 -->
    <div v-else class="file-box">
      <input
        ref="fileInputRef"
        type="file"
        class="hidden-file-input"
        accept=".txt,.md,.pdf,.docx,.png,.jpg,.jpeg"
        @change="onFileChange"
      />

      <div class="drop-card" @click="pickFile">
        <el-icon class="drop-icon"><UploadFilled /></el-icon>
        <div class="drop-text">
          <p class="drop-title">点击选择邀约邮件截图、PDF 或 Word 附件</p>
          <p class="drop-sub">
            支持 {{ INVITATION_FILE_TYPES.join(' / ') }}，单文件不超过 10MB
          </p>
        </div>
      </div>

      <div v-if="picked" class="picked-pill">
        <el-icon><Document /></el-icon>
        <span class="picked-name">{{ picked.name }}</span>
        <el-tag size="small" type="info">{{ picked.fileType }}</el-tag>
        <el-button size="small" text type="primary" @click.stop="pickFile">更换</el-button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.input-pane {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-3);
}

.tab-group {
  margin-bottom: var(--mf-space-2);
}

.text-box {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-2);
}

.tip {
  margin: 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.file-box {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-3);
}

.hidden-file-input {
  display: none;
}

.drop-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--mf-space-6) var(--mf-space-4);
  background-color: var(--mf-bg-subtle);
  border: 1px dashed var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-lg);
  cursor: pointer;
  transition: all var(--mf-duration-fast) var(--mf-ease-out);
}

.drop-card:hover {
  background-color: var(--mf-glass-subtle);
  border-color: var(--mf-primary);
}

.drop-icon {
  font-size: 36px;
  color: var(--mf-primary);
  margin-bottom: var(--mf-space-2);
}

.drop-text {
  text-align: center;
}

.drop-title {
  margin: 0 0 var(--mf-space-1);
  font-size: var(--mf-font-sm);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-primary);
}

.drop-sub {
  margin: 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.picked-pill {
  display: flex;
  gap: var(--mf-space-2);
  align-items: center;
  padding: var(--mf-space-2) var(--mf-space-3);
  background-color: var(--mf-bg-subtle);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-md);
}

.picked-name {
  flex: 1;
  font-size: var(--mf-font-xs);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
