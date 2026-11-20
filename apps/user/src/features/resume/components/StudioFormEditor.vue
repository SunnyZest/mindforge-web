<script setup lang="ts">
import { Delete, Plus, RefreshLeft } from '@element-plus/icons-vue'
import type { StructuredResume } from '@mindforge/shared'

const activeTab = defineModel<'basic' | 'work' | 'projects' | 'edu' | 'raw'>('activeTab', { required: true })
const resumeTitle = defineModel<string>('resumeTitle', { required: true })
const form = defineModel<StructuredResume>('form', { required: true })
const skillsText = defineModel<string>('skillsText', { required: true })
const certsText = defineModel<string>('certsText', { required: true })
const rawContent = defineModel<string>('rawContent', { required: true })

const emit = defineEmits<{
  syncSkillsAndCerts: []
  syncStructuredToRaw: []
  addWork: []
  removeWork: [idx: number]
  addProject: []
  removeProject: [idx: number]
  addEdu: []
  removeEdu: [idx: number]
}>()
</script>

<template>
  <div class="studio__editor">
    <div class="studio__tabs">
      <button
        type="button"
        class="stab"
        :class="{ 'stab--on': activeTab === 'basic' }"
        @click="activeTab = 'basic'"
      >基本信息与技能</button>
      <button
        type="button"
        class="stab"
        :class="{ 'stab--on': activeTab === 'work' }"
        @click="activeTab = 'work'"
      >工作经历 ({{ form.workExperience.length }})</button>
      <button
        type="button"
        class="stab"
        :class="{ 'stab--on': activeTab === 'projects' }"
        @click="activeTab = 'projects'"
      >项目经历 ({{ form.projects.length }})</button>
      <button
        type="button"
        class="stab"
        :class="{ 'stab--on': activeTab === 'edu' }"
        @click="activeTab = 'edu'"
      >教育与证书</button>
      <button
        type="button"
        class="stab"
        :class="{ 'stab--on': activeTab === 'raw' }"
        @click="activeTab = 'raw'"
      >简历原文</button>
    </div>

    <div class="studio__form">
      <!-- Tab 1: 基本信息与技能 -->
      <template v-if="activeTab === 'basic'">
        <div class="fgrid">
          <label class="ffield"><span>简历档案名称</span><el-input v-model="resumeTitle" maxlength="100" placeholder="例如：Java后端开发_张三" /></label>
          <label class="ffield"><span>候选人姓名</span><el-input v-model="form.name" maxlength="50" placeholder="真实姓名" /></label>
          <label class="ffield"><span>目标求职岗位</span><el-input v-model="form.targetPosition" maxlength="128" placeholder="例如：高级 Java 后端工程师" /></label>
          <label class="ffield"><span>工作年限（年）</span><el-input-number v-model="form.yearsOfExperience" :min="0" :max="50" style="width: 100%" /></label>
          <label class="ffield"><span>联系电话</span><el-input v-model="form.phone" maxlength="40" placeholder="手机号" /></label>
          <label class="ffield"><span>电子邮箱</span><el-input v-model="form.email" maxlength="100" placeholder="邮箱地址" /></label>
          <label class="ffield ffield--full"><span>所在城市</span><el-input v-model="form.location" maxlength="60" placeholder="例如：北京 / 上海 / 深圳" /></label>
        </div>
        <label class="ffield">
          <span>个人优势总结（Summary）</span>
          <el-input v-model="form.summary" type="textarea" :rows="4" maxlength="2000" placeholder="提炼核心技术栈、高并发/架构经验与成果..." />
        </label>
        <label class="ffield">
          <span>核心技术栈（用顿号「、」或逗号分隔）</span>
          <el-input v-model="skillsText" type="textarea" :rows="3" placeholder="Java、Spring Boot、MySQL、Redis、Kafka..." @blur="emit('syncSkillsAndCerts')" />
        </label>
      </template>

      <!-- Tab 2: 工作经历 -->
      <template v-else-if="activeTab === 'work'">
        <div v-for="(w, idx) in form.workExperience" :key="idx" class="subcard">
          <div class="subcard__head">
            <strong>工作经历 #{{ idx + 1 }}</strong>
            <el-button size="small" text type="danger" :icon="Delete" @click="emit('removeWork', idx)">删除</el-button>
          </div>
          <div class="fgrid">
            <label class="ffield"><span>公司名称</span><el-input v-model="w.company" placeholder="公司名称" /></label>
            <label class="ffield"><span>担任职位</span><el-input v-model="w.position" placeholder="职位名称" /></label>
            <label class="ffield"><span>开始时间</span><el-input v-model="w.startDate" placeholder="如 2023.07" /></label>
            <label class="ffield"><span>结束时间</span><el-input v-model="w.endDate" placeholder="如 至今 或 2025.06" /></label>
          </div>
          <label class="ffield">
            <span>工作内容与核心业绩（STAR 法则）</span>
            <el-input v-model="w.description" type="textarea" :rows="4" />
          </label>
        </div>
        <el-button :icon="Plus" @click="emit('addWork')">新增一段工作经历</el-button>
      </template>

      <!-- Tab 3: 项目经历 -->
      <template v-else-if="activeTab === 'projects'">
        <div v-for="(p, idx) in form.projects" :key="idx" class="subcard">
          <div class="subcard__head">
            <strong>项目经历 #{{ idx + 1 }}</strong>
            <el-button size="small" text type="danger" :icon="Delete" @click="emit('removeProject', idx)">删除</el-button>
          </div>
          <div class="fgrid">
            <label class="ffield"><span>项目名称</span><el-input v-model="p.name" placeholder="项目名称" /></label>
            <label class="ffield"><span>担任角色</span><el-input v-model="p.role" placeholder="如 核心开发 / 负责人" /></label>
          </div>
          <label class="ffield">
            <span>项目背景、架构设计与量化成果</span>
            <el-input v-model="p.description" type="textarea" :rows="4" />
          </label>
        </div>
        <el-button :icon="Plus" @click="emit('addProject')">新增一段项目经历</el-button>
      </template>

      <!-- Tab 4: 教育与证书 -->
      <template v-else-if="activeTab === 'edu'">
        <div v-for="(e, idx) in form.education" :key="idx" class="subcard">
          <div class="subcard__head">
            <strong>教育经历 #{{ idx + 1 }}</strong>
            <el-button size="small" text type="danger" :icon="Delete" @click="emit('removeEdu', idx)">删除</el-button>
          </div>
          <div class="fgrid">
            <label class="ffield"><span>学校名称</span><el-input v-model="e.school" placeholder="院校名称" /></label>
            <label class="ffield"><span>专业</span><el-input v-model="e.major" placeholder="专业名称" /></label>
            <label class="ffield"><span>学历</span><el-input v-model="e.degree" placeholder="本科 / 硕士 / 博士" /></label>
            <label class="ffield"><span>毕业年份</span><el-input-number v-model="e.endYear" :min="1980" :max="2035" style="width: 100%" /></label>
          </div>
        </div>
        <el-button :icon="Plus" @click="emit('addEdu')">新增教育经历</el-button>
        <label class="ffield" style="margin-top: 12px">
          <span>证书与荣誉奖项（每行一条）</span>
          <el-input v-model="certsText" type="textarea" :rows="3" placeholder="例如：ACM 区域赛银奖&#10;阿里云 ACP 认证" @blur="emit('syncSkillsAndCerts')" />
        </label>
      </template>

      <!-- Tab 5: 简历原文 -->
      <template v-else>
        <div class="raw-toolbar">
          <span>用于 AI 面试出题与职位 JD 匹配分析：</span>
          <el-button size="small" :icon="RefreshLeft" @click="emit('syncStructuredToRaw')">从左侧结构化表单生成全文</el-button>
        </div>
        <el-input v-model="rawContent" type="textarea" :rows="18" maxlength="50000" show-word-limit />
      </template>
    </div>
  </div>
</template>

<style scoped>
.studio__editor {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: var(--mf-radius-lg);
  border: 1px solid var(--mf-glass-border-soft);
  background: var(--mf-glass-card);
}
.studio__tabs {
  display: flex;
  overflow-x: auto;
  border-bottom: 1px solid var(--mf-glass-border-soft);
  background-color: var(--mf-bg-subtle);
}
.stab {
  padding: var(--mf-space-3) var(--mf-space-4);
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
  background: none;
  border: none;
  border-bottom: 2px solid transparent;
  cursor: pointer;
  white-space: nowrap;
  transition: all var(--mf-duration-fast) var(--mf-ease-out);
}
.stab:hover { color: var(--mf-text-primary); }
.stab--on {
  font-weight: var(--mf-weight-medium);
  color: var(--mf-primary);
  border-bottom-color: var(--mf-primary);
  background-color: var(--mf-bg-surface);
}
.studio__form {
  flex: 1;
  padding: var(--mf-space-4);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-3);
}
.fgrid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--mf-space-3);
}
.ffield {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-1);
}
.ffield > span {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
}
.ffield--full { grid-column: 1 / -1; }
.subcard {
  padding: var(--mf-space-3);
  margin-bottom: var(--mf-space-3);
  border-radius: var(--mf-radius-md);
  border: 1px dashed var(--mf-glass-border-soft);
  background-color: var(--mf-bg-subtle);
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-2);
}
.subcard__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--mf-font-xs);
}
.raw-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-2);
  align-items: center;
  justify-content: space-between;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}
</style>
