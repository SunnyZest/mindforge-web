<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import {
  BizError,
  type InterviewCreateDTO,
  type InterviewDifficulty,
  type InterviewType,
  type JobVO,
  type ResumeVO,
} from '@mindforge/shared'

import { interviewApi } from '@/api/interview'
import { jobApi } from '@/api/job'
import { resumeApi } from '@/api/resume'

const router = useRouter()

const visible = defineModel<boolean>({ required: true })
const emit = defineEmits<{ created: [id: string] }>()

const formRef = ref<FormInstance>()
const saving = ref(false)
const loadingRefs = ref(false)

const resumes = ref<ResumeVO[]>([])
const jobs = ref<JobVO[]>([])

const form = reactive({
  title: '',
  resumeId: '',
  jobId: '',
  interviewType: 'TECHNICAL' as InterviewType,
  difficulty: 'MEDIUM' as InterviewDifficulty,
  questionCount: 5,
})

const rules: FormRules<typeof form> = {
  title: [{ max: 255, message: '最长 255 个字符', trigger: 'blur' }],
  questionCount: [
    { required: true, message: '请选择题目数量', trigger: 'change' },
    // 上下限照抄后端的 @Min(1) / @Max(20)
    { type: 'number', min: 1, max: 20, message: '1~20 道', trigger: 'change' },
  ],
}

const TYPES: { value: InterviewType; label: string; desc: string }[] = [
  { value: 'TECHNICAL', label: '技术面', desc: '考察技术深度' },
  { value: 'BEHAVIORAL', label: '行为面', desc: '考察经历与协作' },
  { value: 'MIXED', label: '综合面', desc: '两者混合' },
]

const DIFFICULTIES: { value: InterviewDifficulty; label: string }[] = [
  { value: 'EASY', label: '简单' },
  { value: 'MEDIUM', label: '中等' },
  { value: 'HARD', label: '困难' },
]

/** 是否有可用的解析就绪资源 */
const hasSelectable = computed(
  () =>
    resumes.value.some((r) => r.parseStatus === 'SUCCESS') ||
    jobs.value.some((j) => j.parseStatus === 'SUCCESS'),
)

function goToResumes(): void {
  visible.value = false
  void router.push({ name: 'resumes' })
}

function goToJobs(): void {
  visible.value = false
  void router.push({ name: 'jobs' })
}

function fillQuickPreset(presetTitle: string): void {
  form.title = presetTitle
  ElMessage.success(`已载入快速体验预设「${presetTitle}」`)
}

/** 拉可选的简历和职位 —— 都只取已解析的（没解析的话 AI 没东西可依） */
async function loadRefs(): Promise<void> {
  loadingRefs.value = true
  try {
    const [r, j] = await Promise.all([
      resumeApi.page({ page: 1, pageSize: 50 }),
      jobApi.page({ page: 1, pageSize: 50 }),
    ])
    resumes.value = r.records
    jobs.value = j.records
  } catch {
    // 拉不到不影响创建 —— 这两个都是可空的，用户可以开「通用面试」
    resumes.value = []
    jobs.value = []
  } finally {
    loadingRefs.value = false
  }
}

/**
 * 每次打开都清空。
 *
 * ⚠️ 必须做：`destroy-on-close` 只销毁 el-form 这个组件实例，
 *    上面那个 `reactive(form)` 对象是【本组件自己的】，会一直留着 ——
 *    不清的话第二次打开会看到上次填的标题和选项。
 */
watch(visible, (open) => {
  if (open) reset()
})

function reset(): void {
  form.title = ''
  form.resumeId = ''
  form.jobId = ''
  form.interviewType = 'TECHNICAL'
  form.difficulty = 'MEDIUM'
  form.questionCount = 5
  formRef.value?.clearValidate()
}

onMounted(loadRefs)

async function onSubmit(): Promise<void> {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  // ⚠️ 既没选简历也没选职位时，要求至少提供一个明确的面试标题（如「Java 研发工程师」），
  //    后端与 AI 会依据该标题结合全站官方智库自动定制全真考卷，杜绝新手卡死无从上手的死胡同。
  if (!form.resumeId && !form.jobId && !form.title.trim()) {
    ElMessage.warning('请选择关联简历/职位，或填写面试标题（例如：Java 核心研发、全栈工程师）以启动演练')
    return
  }

  saving.value = true
  try {
    // ⚠️ 空串要转 undefined —— 后端把空串当成「传了个空 id」会去查库然后报错，
    //    而 undefined 才是「不传这个字段」的语义。
    const dto: InterviewCreateDTO = {
      title: form.title.trim() || undefined,
      resumeId: form.resumeId || undefined,
      jobId: form.jobId || undefined,
      interviewType: form.interviewType,
      difficulty: form.difficulty,
      questionCount: form.questionCount,
    }
    const created = await interviewApi.create(dto)
    ElMessage.success('已创建，接着点「生成题目」')
    visible.value = false
    emit('created', created.id)
  } catch (e) {
    ElMessage.error(e instanceof BizError ? e.message : '创建失败')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <!-- ⚠️ append-to-body 不能少（卡片有 backdrop-filter + overflow:hidden，不加会被裁） -->
  <el-dialog v-model="visible" title="新建模拟面试" width="min(600px, 92vw)" append-to-body destroy-on-close>
    <!-- 新手无门槛开局引导：当用户还没上传简历或目标职位时展示，杜绝无从上手的死胡同 -->
    <div v-if="!loadingRefs && !hasSelectable" class="newcomer-box">
      <div class="newcomer-box__head">
        <span class="newcomer-box__tag">新手极速体验</span>
        <span class="newcomer-box__title">尚未准备简历或目标岗位？</span>
      </div>
      <p class="newcomer-box__desc">
        建议先准备真实简历或职位以获得最高个性化出题；也可以直接<strong>选择下方预设</strong>，即刻体验官方智库全真模拟：
      </p>
      <div class="newcomer-box__presets">
        <el-button
          size="small"
          plain
          round
          @click="fillQuickPreset('Java 核心研发工程师 (大厂高频演练)')"
        >
          ☕ Java 研发岗
        </el-button>
        <el-button
          size="small"
          plain
          round
          @click="fillQuickPreset('前端全栈开发工程师 (Vue/React 演练)')"
        >
          ⚡ 前端全栈岗
        </el-button>
        <el-button
          size="small"
          plain
          round
          @click="fillQuickPreset('后端系统架构 (高并发/微服务演练)')"
        >
          🏗️ 后端架构岗
        </el-button>
      </div>
    </div>

    <el-form
      ref="formRef"
      v-loading="loadingRefs"
      :model="form"
      :rules="rules"
      label-position="top"
      @submit.prevent="onSubmit"
    >
      <el-form-item label="面试标题" prop="title">
        <el-input v-model="form.title" placeholder="如：Java 核心研发工程师，留空则按职位/简历自动生成" maxlength="255" />
      </el-form-item>

      <!-- 这两个都可空 —— 不选且填写标题即为「通用模拟面试」，AI 结合官方智库真题定制考卷 -->
      <div class="row">
        <el-form-item label="基于简历">
          <el-select v-model="form.resumeId" placeholder="不选这个" clearable>
            <el-option
              v-for="r in resumes"
              :key="r.id"
              :label="r.name"
              :value="r.id"
              :disabled="r.parseStatus !== 'SUCCESS'"
            >
              <span>{{ r.name }}</span>
              <!-- 没解析的标出来并禁用 —— 后端没结构化数据可用，出了题也不贴简历 -->
              <span v-if="r.parseStatus !== 'SUCCESS'" class="opt__hint">（未解析）</span>
            </el-option>
          </el-select>
          <p v-if="!loadingRefs && resumes.length === 0" class="field-link">
            暂无已解析简历，<el-button link type="primary" size="small" @click="goToResumes">去上传简历 ➔</el-button>
          </p>
        </el-form-item>

        <el-form-item label="基于职位">
          <el-select v-model="form.jobId" placeholder="不选这个" clearable>
            <el-option
              v-for="j in jobs"
              :key="j.id"
              :label="j.title"
              :value="j.id"
              :disabled="j.parseStatus !== 'SUCCESS'"
            >
              <span>{{ j.title }}</span>
              <span v-if="j.parseStatus !== 'SUCCESS'" class="opt__hint">（未解析）</span>
            </el-option>
          </el-select>
          <p v-if="!loadingRefs && jobs.length === 0" class="field-link">
            暂无已录入职位，<el-button link type="primary" size="small" @click="goToJobs">去添加职位 ➔</el-button>
          </p>
        </el-form-item>
      </div>

      <p class="hint hint--top">
        💡 建议选择<strong>简历或职位</strong>；若均未选择，将根据您填写的<strong>面试标题</strong>与全站官方智库自动定制全真考卷。
      </p>

      <el-form-item label="面试类型">
        <el-radio-group v-model="form.interviewType">
          <el-radio-button v-for="t in TYPES" :key="t.value" :value="t.value">
            {{ t.label }}
          </el-radio-button>
        </el-radio-group>
        <p class="hint">{{ TYPES.find((t) => t.value === form.interviewType)?.desc }}</p>
      </el-form-item>

      <el-form-item label="难度">
        <el-radio-group v-model="form.difficulty">
          <el-radio-button v-for="d in DIFFICULTIES" :key="d.value" :value="d.value">
            {{ d.label }}
          </el-radio-button>
        </el-radio-group>
      </el-form-item>

      <el-form-item label="题目数量" prop="questionCount">
        <el-input-number v-model="form.questionCount" :min="1" :max="20" />
        <span class="hint hint--inline">1~20 道，越多越久</span>
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="saving" @click="onSubmit">创建</el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--mf-space-4);
}

@media (width <= 640px) {
  .row {
    grid-template-columns: 1fr;
  }
}

.opt__hint {
  margin-left: var(--mf-space-2);
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.hint {
  margin: var(--mf-space-1) 0 0;
  font-size: var(--mf-font-xs);
  line-height: 1.6;
  color: var(--mf-text-tertiary);
}

.hint--top {
  margin: 0 0 var(--mf-space-4);
  padding: var(--mf-space-3);
  font-size: var(--mf-font-xs);
  line-height: 1.6;
  color: var(--mf-text-tertiary);
  background-color: var(--mf-bg-subtle);
  border-radius: var(--mf-radius-sm);
}

.hint--inline {
  margin: 0 0 0 var(--mf-space-3);
}

.field-link {
  margin: var(--mf-space-1) 0 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.newcomer-box {
  margin-bottom: var(--mf-space-4);
  padding: var(--mf-space-3) var(--mf-space-4);
  background: var(--mf-glass-card);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-md);
}

.newcomer-box__head {
  display: flex;
  align-items: center;
  gap: var(--mf-space-2);
  margin-bottom: var(--mf-space-1);
}

.newcomer-box__tag {
  display: inline-block;
  padding: 1px 7px;
  font-size: 11px;
  font-weight: var(--mf-weight-semibold);
  color: #fff;
  background: var(--mf-gradient-accent);
  border-radius: var(--mf-radius-pill);
}

.newcomer-box__title {
  font-size: var(--mf-font-sm);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-primary);
}

.newcomer-box__desc {
  margin: 0 0 var(--mf-space-2);
  font-size: var(--mf-font-xs);
  line-height: 1.6;
  color: var(--mf-text-secondary);
}

.newcomer-box__presets {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-2);
}
</style>
