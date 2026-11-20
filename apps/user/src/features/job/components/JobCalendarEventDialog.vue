<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import {
  BizError,
  JOB_EVENT_TYPE_LABELS,
  type JobEventMode,
  type JobEventSaveDTO,
  type JobEventStatus,
  type JobEventType,
  type JobEventVO,
  type JobVO,
} from '@mindforge/shared'
import { calendarApi } from '@/api/calendar'
import {
  MODE_OPTIONS,
  STATUS_OPTIONS,
  TYPE_OPTIONS,
} from '../composables/useCalendarGridMatrix'

const props = defineProps<{
  modelValue: boolean
  editing: JobEventVO | null
  jobs: JobVO[]
  defaultDateKey?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  saved: [eventAt: string]
}>()

const visible = computed({
  get: () => props.modelValue,
  set: (v: boolean) => emit('update:modelValue', v),
})

const submitting = ref(false)
const autoTitle = ref('')

const form = reactive({
  jobId: '',
  eventType: 'INTERVIEW_1' as JobEventType,
  title: '',
  eventAt: '',
  durationMinutes: 60 as number | null,
  eventMode: 'ONLINE' as JobEventMode | '',
  location: '',
  note: '',
  status: 'PENDING' as JobEventStatus,
})

function suggestTitle(): string {
  const job = props.jobs.find((j) => j.id === form.jobId)
  const label = JOB_EVENT_TYPE_LABELS[form.eventType]
  const company = job?.companyName?.trim()
  return company ? `${company} ${label}` : label
}

function refreshAutoTitle(): void {
  if (form.title.trim() === '' || form.title === autoTitle.value) {
    autoTitle.value = suggestTitle()
    form.title = autoTitle.value
  }
}

watch(() => [form.jobId, form.eventType], refreshAutoTitle)

watch(
  () => [props.modelValue, props.editing, props.defaultDateKey] as const,
  ([open, ev, defaultDate]) => {
    if (!open) return
    if (ev) {
      form.jobId = ev.jobId
      form.eventType = ev.eventType
      form.title = ev.title
      form.eventAt = ev.eventAt.length === 16 ? `${ev.eventAt}:00` : ev.eventAt
      form.durationMinutes = ev.durationMinutes
      form.eventMode = ev.eventMode ?? ''
      form.location = ev.location ?? ''
      form.note = ev.note ?? ''
      form.status = ev.status
      autoTitle.value = ''
    } else {
      const day = defaultDate ?? new Date().toISOString().slice(0, 10)
      form.jobId = props.jobs[0]?.id ?? ''
      form.eventType = 'INTERVIEW_1'
      form.title = ''
      form.eventAt = `${day}T10:00:00`
      form.durationMinutes = 60
      form.eventMode = 'ONLINE'
      form.location = ''
      form.note = ''
      form.status = 'PENDING'
      autoTitle.value = ''
      refreshAutoTitle()
    }
  },
  { immediate: true },
)

async function submit(): Promise<void> {
  if (!form.jobId) {
    ElMessage.warning('请选择关联职位')
    return
  }
  if (!form.title.trim()) {
    ElMessage.warning('请填写标题')
    return
  }
  if (!form.eventAt) {
    ElMessage.warning('请选择开始时间')
    return
  }

  const dto: JobEventSaveDTO = {
    jobId: form.jobId,
    eventType: form.eventType,
    title: form.title.trim(),
    eventAt: form.eventAt,
    durationMinutes: form.durationMinutes,
    eventMode: form.eventMode || null,
    location: form.location.trim() || null,
    note: form.note.trim() || null,
    status: form.status,
  }

  submitting.value = true
  try {
    if (props.editing) {
      await calendarApi.update(props.editing.id, dto)
      ElMessage.success('日程已更新')
    } else {
      await calendarApi.create(dto)
      ElMessage.success('日程已添加')
    }
    visible.value = false
    emit('saved', form.eventAt)
  } catch (e) {
    ElMessage.error(e instanceof BizError ? e.message : '保存失败')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <el-dialog
    v-model="visible"
    :title="editing ? '编辑日程' : '新建日程'"
    width="min(560px, 92vw)"
    append-to-body
  >
    <el-form label-width="76px" label-position="right">
      <el-form-item label="职位" required>
        <el-select v-model="form.jobId" filterable placeholder="选择关联职位" class="form__full">
          <el-option
            v-for="j in jobs"
            :key="j.id"
            :label="j.companyName ? `${j.companyName} · ${j.title}` : j.title"
            :value="j.id"
          />
        </el-select>
      </el-form-item>

      <el-form-item label="类型" required>
        <el-radio-group v-model="form.eventType">
          <el-radio-button v-for="o in TYPE_OPTIONS" :key="o.value" :value="o.value">
            {{ o.label }}
          </el-radio-button>
        </el-radio-group>
      </el-form-item>

      <el-form-item label="标题" required>
        <el-input v-model="form.title" maxlength="255" placeholder="如：字节跳动 技术一面" />
      </el-form-item>

      <el-form-item label="开始时间" required>
        <el-date-picker
          v-model="form.eventAt"
          type="datetime"
          placeholder="选择日期与时间"
          format="YYYY-MM-DD HH:mm"
          value-format="YYYY-MM-DDTHH:mm:ss"
          class="form__full"
        />
      </el-form-item>

      <el-form-item label="时长">
        <el-input-number v-model="form.durationMinutes" :min="0" :max="1440" :step="15" />
        <span class="form__unit">分钟（留空表示不确定）</span>
      </el-form-item>

      <el-form-item label="形式">
        <el-radio-group v-model="form.eventMode">
          <el-radio-button v-for="o in MODE_OPTIONS" :key="o.value" :value="o.value">
            {{ o.label }}
          </el-radio-button>
          <el-radio-button value="">未定</el-radio-button>
        </el-radio-group>
      </el-form-item>

      <el-form-item label="地点">
        <el-input v-model="form.location" maxlength="500" placeholder="线下地址 / 会议链接" />
      </el-form-item>

      <el-form-item label="备注">
        <el-input
          v-model="form.note"
          type="textarea"
          :rows="2"
          maxlength="1000"
          show-word-limit
          placeholder="面试官、准备要点"
        />
      </el-form-item>

      <el-form-item v-if="editing" label="状态">
        <el-radio-group v-model="form.status">
          <el-radio-button v-for="o in STATUS_OPTIONS" :key="o.value" :value="o.value">
            {{ o.label }}
          </el-radio-button>
        </el-radio-group>
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="submit">
        {{ editing ? '保存' : '添加' }}
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.form__full {
  width: 100%;
}

.form__unit {
  margin-left: 8px;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}
</style>
