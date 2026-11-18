<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'
import { computed, reactive, ref, watch } from 'vue'

import {
  BizError,
  type AgentSkillCreateDTO,
  type AgentSkillUpdateDTO,
  type AgentSkillVO,
  type AgentToolVO,
} from '@mindforge/shared'

import { agentApi } from '@/api/agent'

const props = defineProps<{
  modelValue: boolean
  skill: AgentSkillVO | null
  availableTools: AgentToolVO[]
}>()

const emit = defineEmits<{
  'update:modelValue': [v: boolean]
  saved: []
}>()

const isEdit = computed(() => props.skill !== null)

const formRef = ref<FormInstance>()
const saving = ref(false)
const selectedTools = ref<string[]>([])

const SOP_TEMPLATE = `## 执行步骤
1. 先调用相关工具获取用户的真实上下文数据（禁止凭空编造）。
2. 结合用户目标，按优先级拆分分析维度并给出可执行结论。

## 输出规范
- 使用清晰的分点 Markdown 排版；
- 若某个数据缺失，明确提示用户补充而非猜测。`

const form = reactive({
  code: '',
  name: '',
  description: '',
  instructionMarkdown: SOP_TEMPLATE,
  status: 1,
  sortOrder: 100,
})

function resetFromProps(): void {
  if (props.skill) {
    form.code = props.skill.code
    form.name = props.skill.name
    form.description = props.skill.description
    form.instructionMarkdown = props.skill.instructionMarkdown
    form.status = props.skill.status
    form.sortOrder = props.skill.sortOrder
    selectedTools.value = (props.skill.recommendedTools ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  } else {
    form.code = ''
    form.name = ''
    form.description = ''
    form.instructionMarkdown = SOP_TEMPLATE
    form.status = 1
    form.sortOrder = 100
    selectedTools.value = []
  }
  formRef.value?.clearValidate()
}

watch(
  () => props.modelValue,
  (open) => {
    if (open) resetFromProps()
  },
)

const rules: FormRules = {
  code: [
    { required: true, message: '请填写技能编码', trigger: 'blur' },
    {
      pattern: /^[a-z][a-z0-9_]{1,63}$/,
      message: '须以小写字母开头，由 2~64 位小写字母、数字或下划线组成',
      trigger: 'blur',
    },
  ],
  name: [{ required: true, message: '请填写技能名称', trigger: 'blur' }],
  description: [{ required: true, message: '请填写触发场景摘要', trigger: 'blur' }],
  instructionMarkdown: [{ required: true, message: '请填写完整 SOP 手册', trigger: 'blur' }],
}

async function onSubmit(): Promise<void> {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  const recommendedTools = selectedTools.value.join(',') || undefined

  saving.value = true
  try {
    if (isEdit.value && props.skill) {
      const dto: AgentSkillUpdateDTO = {
        name: form.name.trim(),
        description: form.description.trim(),
        instructionMarkdown: form.instructionMarkdown.trim(),
        recommendedTools: selectedTools.value.join(','),
        status: form.status,
        sortOrder: form.sortOrder,
      }
      await agentApi.updateSkill(props.skill.id, dto)
      ElMessage.success('领域技能已更新并热刷新生效')
    } else {
      const dto: AgentSkillCreateDTO = {
        code: form.code.trim(),
        name: form.name.trim(),
        description: form.description.trim(),
        instructionMarkdown: form.instructionMarkdown.trim(),
        recommendedTools,
        status: form.status,
        sortOrder: form.sortOrder,
      }
      await agentApi.createSkill(dto)
      ElMessage.success('领域技能已创建并热刷新生效')
    }
    emit('update:modelValue', false)
    emit('saved')
  } catch (e) {
    ElMessage.error(e instanceof BizError ? e.message : '保存失败')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <el-dialog
    :model-value="modelValue"
    :title="isEdit ? '编辑领域技能（Skill）' : '新增领域技能（Skill）'"
    width="min(720px, 94vw)"
    append-to-body
    :close-on-click-modal="false"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <el-alert
      type="info"
      :closable="false"
      show-icon
      class="skill-alert"
      title="渐进式披露机制：日常对话只向大模型注入「技能编码 + 触发摘要」（极省 Token）；仅当任务命中时，Agent 自动调用 load_skill 按需加载完整 SOP。"
    />

    <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
      <div class="grid-2">
        <el-form-item label="技能编码（供 load_skill 调用）" prop="code">
          <el-input
            v-model="form.code"
            :disabled="isEdit"
            placeholder="如 salary_negotiation_sop"
            maxlength="64"
          />
        </el-form-item>

        <el-form-item label="技能名称" prop="name">
          <el-input v-model="form.name" placeholder="如 谈薪博弈策略指导" maxlength="128" />
        </el-form-item>
      </div>

      <el-form-item label="触发场景摘要（常驻 System Prompt，建议 1~2 句话）" prop="description">
        <el-input
          v-model="form.description"
          type="textarea"
          :rows="2"
          maxlength="512"
          show-word-limit
          placeholder="例如：当用户询问薪资谈判、Offer 对比或想了解如何和 HR 争取更高总包时加载本技能。"
        />
      </el-form-item>

      <el-form-item label="建议搭配的工具（可选，便于引导 Agent 组合调用）">
        <el-select
          v-model="selectedTools"
          multiple
          filterable
          allow-create
          default-first-option
          placeholder="选择或输入建议工具编码"
          style="width: 100%"
        >
          <el-option
            v-for="t in availableTools"
            :key="t.code"
            :label="`${t.name} (${t.code})`"
            :value="t.code"
          />
        </el-select>
      </el-form-item>

      <el-form-item label="完整 SOP 执行手册（Markdown，按需加载）" prop="instructionMarkdown">
        <el-input
          v-model="form.instructionMarkdown"
          type="textarea"
          :rows="10"
          class="mono-input"
          maxlength="20000"
          show-word-limit
        />
      </el-form-item>

      <div class="grid-2">
        <el-form-item label="排序权重（越小越靠前）">
          <el-input-number v-model="form.sortOrder" :min="0" :max="9999" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch
            v-model="form.status"
            :active-value="1"
            :inactive-value="0"
            active-text="启用"
            inactive-text="禁用"
          />
        </el-form-item>
      </div>
    </el-form>

    <template #footer>
      <el-button @click="emit('update:modelValue', false)">取消</el-button>
      <el-button type="primary" :loading="saving" @click="onSubmit">保存</el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.skill-alert {
  margin-bottom: var(--mf-space-4);
}

.grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--mf-space-3);
}

@media (width <= 640px) {
  .grid-2 {
    grid-template-columns: 1fr;
  }
}

.mono-input :deep(textarea) {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  line-height: 1.6;
}
</style>
