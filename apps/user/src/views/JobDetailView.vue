<script setup lang="ts">
import { Aim, Back, Edit, Link, MagicStick, Promotion } from '@element-plus/icons-vue'

import JobCrmDialog from '@/features/job/components/JobCrmDialog.vue'
import JobFormDialog from '@/features/job/components/JobFormDialog.vue'
import JobStructuredPanel from '@/features/job/components/JobStructuredPanel.vue'
import { useJobDetail } from '@/features/job/composables/useJobDetail'
import ResumeJobMatchPanel from '@/features/resume/components/ResumeJobMatchPanel.vue'

/**
 * 职位详情页：左原文 / 右结构化对照 + 简历匹配分析。
 * 加载、解析、原文高亮与定位逻辑在 features/job/composables/useJobDetail。
 */
const {
  id,
  loading,
  parsing,
  crmDialogVisible,
  formVisible,
  detail,
  rawRef,
  rawParts,
  missNote,
  safeSourceUrl,
  STAGE_LABELS,
  load,
  onParse,
  locate,
  scrollToMatch,
  goBack,
} = useJobDetail()
</script>

<template>
  <div v-loading="loading" class="page">
    <header class="head">
      <el-button text :icon="Back" @click="goBack">返回列表</el-button>

      <div class="head__main">
        <h1 class="head__title">{{ detail?.title ?? '职位' }}</h1>
        <p class="head__meta">
          {{
            [detail?.companyName, detail?.location].filter(Boolean).join(' · ') || '未填公司/地点'
          }}
          <template v-if="detail?.experienceRequired"> · {{ detail.experienceRequired }}</template>
          <template v-if="detail?.educationRequired"> · {{ detail.educationRequired }}</template>
        </p>
      </div>

      <div class="head__actions">
        <!-- 锚点直达：一键跳转至下方简历与岗位的双向匹配分析 -->
        <el-button
          type="success"
          plain
          :icon="Aim"
          :disabled="!detail"
          @click="scrollToMatch"
        >
          匹配我的简历 ▾
        </el-button>

        <el-button
          type="primary"
          plain
          :icon="Promotion"
          :disabled="!detail"
          @click="crmDialogVisible = true"
        >
          求职跟进 ({{ STAGE_LABELS[detail?.applicationStage ?? 'WISHLIST'] }})
        </el-button>
        <el-button :icon="Edit" :disabled="!detail" @click="formVisible = true">编辑</el-button>
        <el-button :icon="MagicStick" :loading="parsing" :disabled="parsing" @click="onParse">
          {{ parsing ? '解析中' : detail?.parseStatus === 'SUCCESS' ? '重新解析' : '解析' }}
        </el-button>
      </div>
    </header>

    <el-alert
      v-if="detail?.parseStatus === 'FAILED'"
      type="error"
      :closable="false"
      show-icon
      title="解析失败"
      :description="detail.errorMessage || '原因未知，可以点「重试解析」再试一次'"
    />

    <div class="split">
      <!-- 左：JD 原文 -->
      <section class="pane">
        <h2 class="pane__title">
          职位描述原文
          <a
            v-if="safeSourceUrl"
            class="pane__link"
            :href="safeSourceUrl"
            target="_blank"
            rel="noopener noreferrer"
          >
            <el-icon><Link /></el-icon>原链接
          </a>
        </h2>
        <pre ref="rawRef" class="raw">{{ rawParts.before }}<mark
            v-if="rawParts.hit"
            class="raw__hit"
          >{{ rawParts.hit }}</mark>{{ rawParts.after }}</pre>
        <p v-if="missNote" class="pane__note">{{ missNote }}</p>
      </section>

      <!-- 右：结构化 -->
      <section class="pane">
        <h2 class="pane__title">
          结构化结果
          <span v-if="!detail?.structuredJson" class="pane__hint">（还没解析）</span>
        </h2>

        <JobStructuredPanel
          :structured="detail?.structuredJson ?? null"
          :updated-at="detail?.updatedAt ?? null"
          @locate="locate"
        />
      </section>
    </div>

    <!-- ---------- 简历与岗位智能匹配分析 ---------- -->
    <div id="job-match-section">
      <ResumeJobMatchPanel
        :job-id="id"
        :job-title="detail?.title ?? ''"
        :job-parsed="detail?.parseStatus === 'SUCCESS'"
      />
    </div>

    <!-- 编辑弹窗。传 detail 就行 —— JobDetailVO 结构上包含 JobVO 的全部字段。
         保存后重新拉一次，让左边的原文和右边的结构化都跟着更新。 -->
    <JobFormDialog v-model="formVisible" :job="detail" @saved="load" />

    <!-- 求职跟进 CRM 弹窗 -->
    <JobCrmDialog v-model="crmDialogVisible" :job="detail" @saved="load" />
  </div>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-6);
  max-width: 1240px;
  margin: 0 auto;
}

.head {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-4);
  align-items: center;
}

.head__main {
  flex: 1;
  min-width: 0;
}

.head__title {
  margin: 0 0 var(--mf-space-1);
  font-size: var(--mf-font-xl);
  font-weight: var(--mf-weight-semibold);
  letter-spacing: -0.02em;
}

.head__meta {
  margin: 0;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
  line-height: 1.6;
}

.head__actions {
  display: flex;
  gap: var(--mf-space-2);
  align-items: center;
}

/* ---------- 左右对照 ---------- */
.split {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--mf-space-6);
  align-items: start;
}

@media (width <= 1000px) {
  .split {
    grid-template-columns: 1fr;
  }
}

.pane {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-4);
  padding: var(--mf-space-4) 0;
  border-top: 1px solid var(--mf-border-soft);
}

.pane__title {
  display: flex;
  gap: var(--mf-space-3);
  align-items: baseline;
  margin: 0;
  font-size: var(--mf-font-sm);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-secondary);
}

.pane__link {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  font-size: var(--mf-font-xs);
  font-weight: 400;
  color: var(--mf-primary-text);
  text-decoration: none;
}

.pane__link:hover {
  text-decoration: underline;
}

.pane__hint {
  font-size: var(--mf-font-xs);
  font-weight: 400;
  color: var(--mf-text-tertiary);
}

.pane__note {
  margin: 0;
  font-size: var(--mf-font-xs);
  line-height: 1.6;
  color: var(--mf-text-tertiary);
}

.raw {
  max-height: 640px;
  margin: 0;
  overflow-y: auto;
  font-family: inherit;
  font-size: var(--mf-font-sm);
  line-height: 1.8;
  color: var(--mf-text-secondary);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.raw__hit {
  padding: 1px 2px;
  color: var(--mf-text-primary);
  background-color: var(--mf-warning-subtle);
  border-radius: 3px;
  animation: flash 1.2s var(--mf-ease-out);
}

@keyframes flash {
  0% {
    background-color: var(--mf-warning);
  }
  100% {
    background-color: var(--mf-warning-subtle);
  }
}

@media (prefers-reduced-motion: reduce) {
  .raw__hit {
    animation: none;
  }
}
</style>
