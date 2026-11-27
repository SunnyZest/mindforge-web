<script setup lang="ts">
import { ArrowRight, Briefcase, Document, Microphone } from '@element-plus/icons-vue'
import { useRouter } from 'vue-router'

defineProps<{
  stats: {
    resumeCount: number
    appliedCount: number
    weakCount: number
  }
}>()

const router = useRouter()
</script>

<template>
  <div class="pipeline-screen">
    <!-- 屏头 -->
    <div v-reveal="{ delay: 0, duration: 720 }" class="screen-meta">
      <div>
        <div class="screen-tag">01 · 求职全流程</div>
        <h2 class="screen-title">求职全流程演示</h2>
        <p class="screen-desc">
          简历、职位、面试，一步步推进
        </p>
      </div>
    </div>

    <!-- 3 关卡卡片网格 -->
    <div class="pipeline-grid">
      <!-- 关卡 01: 简历 -->
      <div
        v-reveal="{ delay: 80, beam: true }"
        class="pipeline-card card-blue"
        @click="router.push('/resumes')"
      >
        <div class="card-content">
          <div class="step-badge">STAGE 01 · 打好基础</div>
          <div class="step-icon">
            <el-icon><Document /></el-icon>
          </div>
          <h3 class="card-heading">简历中心 & AI 精修</h3>
          <p class="card-summary">
            读懂 PDF / Word 简历，AI 逐段给出改写建议，支持导出 A4 排版的求职简历
          </p>

          <!-- 拟真微预览组件填充 -->
          <div class="mini-panel">
            <div class="mini-row">
              <span class="mini-label">核心求职简历</span>
              <span v-if="stats.resumeCount > 0" class="mini-badge text-emerald">
                已解析就绪 ({{ stats.resumeCount }} 份)
              </span>
              <span v-else class="mini-badge text-emerald">暂无简历，点击上传</span>
            </div>
          </div>
        </div>

        <div class="card-footer">
          <span>进入简历精修</span>
          <el-icon class="footer-arrow"><ArrowRight /></el-icon>
        </div>
      </div>

      <!-- 关卡 02: 职位看板 -->
      <div
        v-reveal="{ delay: 200, beam: true }"
        class="pipeline-card card-purple"
        @click="router.push('/jobs?view=kanban')"
      >
        <div class="card-content">
          <div class="step-badge">STAGE 02 · 需求拆解</div>
          <div class="step-icon">
            <el-icon><Briefcase /></el-icon>
          </div>
          <h3 class="card-heading">目标职位 & 投递看板</h3>
          <p class="card-summary">
            一键录入职位描述，自动提炼考察重点，8 个阶段的投递看板与日程管理
          </p>

          <!-- 拟真微预览组件填充 -->
          <div class="mini-panel">
            <div class="mini-row">
              <span class="mini-label">重点追踪职位</span>
              <span v-if="stats.appliedCount > 0" class="mini-badge text-purple">
                推进中 ({{ stats.appliedCount }} 个)
              </span>
              <span v-else class="mini-badge text-purple">暂无进行中的投递</span>
            </div>
          </div>
        </div>

        <div class="card-footer">
          <span>进入投递看板</span>
          <el-icon class="footer-arrow"><ArrowRight /></el-icon>
        </div>
      </div>

      <!-- 关卡 03: 实战演练 -->
      <div
        v-reveal="{ delay: 320, beam: true }"
        class="pipeline-card card-amber"
        @click="router.push('/interviews')"
      >
        <div class="card-content">
          <div class="step-badge">STAGE 03 · 实战演练</div>
          <div class="step-icon">
            <el-icon><Microphone /></el-icon>
          </div>
          <h3 class="card-heading">模拟面试 & 错题复盘</h3>
          <p class="card-summary">
            结合简历与目标岗位针对性出题，多轮追问还原真实面试，错题自动归集逐题攻克
          </p>

          <!-- 拟真微预览组件填充 -->
          <div class="mini-panel">
            <div class="mini-row">
              <span class="mini-label">专属面试题</span>
              <span class="mini-badge text-amber">层层深入追问</span>
            </div>
            <div class="mini-row">
              <span class="mini-label">待攻克薄弱项</span>
              <span v-if="stats.weakCount > 0" class="mini-hint text-rose">
                错题本 {{ stats.weakCount }} 题待重练
              </span>
              <span v-else class="mini-hint text-rose">暂无待重练错题</span>
            </div>
          </div>
        </div>

        <div class="card-footer">
          <span>进入模拟面试</span>
          <el-icon class="footer-arrow"><ArrowRight /></el-icon>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pipeline-screen {
  display: flex;
  flex-direction: column;
  width: 100%;
}

.screen-meta {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: var(--mf-space-6);
}

.screen-tag {
  display: inline-flex;
  align-items: center;
  color: var(--mf-primary);
  font-size: 11px;
  font-weight: var(--mf-weight-bold);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  margin-bottom: 8px;
}

.screen-title {
  margin: 0 0 4px;
  font-size: clamp(24px, 2.8vw, 32px);
  font-weight: var(--mf-weight-bold);
  letter-spacing: -0.02em;
  color: var(--mf-text-primary);
}

.screen-desc {
  margin: 0;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
}

/* 3 个阶段：无卡片容器，用分隔线和留白分组 */
.pipeline-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0 var(--mf-space-8);
}

.pipeline-card {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 360px;
  padding: var(--mf-space-5) 0;
  border-top: 1px solid var(--mf-border-soft);
  cursor: pointer;
}

.pipeline-card:hover .card-heading,
.pipeline-card:hover .card-footer {
  color: var(--mf-primary);
}

.step-badge {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px;
  font-weight: var(--mf-weight-semibold);
  color: var(--mf-text-tertiary);
  margin-bottom: var(--mf-space-3);
  letter-spacing: 0.04em;
}

.step-icon {
  display: flex;
  align-items: center;
  margin-bottom: var(--mf-space-4);
  font-size: 22px;
}

.card-blue .step-icon { color: #3b82f6; }
.card-purple .step-icon { color: #8b5cf6; }
.card-amber .step-icon { color: #f59e0b; }

.card-heading {
  margin: 0 0 8px;
  font-size: 19px;
  font-weight: var(--mf-weight-bold);
  color: var(--mf-text-primary);
}

.card-summary {
  margin: 0 0 var(--mf-space-5);
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
  line-height: 1.6;
}

/* 阶段数据：平铺两行，用细分隔线 */
.mini-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: var(--mf-space-4);
  padding: 10px 0;
  border-top: 1px solid var(--mf-border-soft);
  border-bottom: 1px solid var(--mf-border-soft);
}

.mini-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
}

.mini-label {
  color: var(--mf-text-primary);
  font-weight: var(--mf-weight-medium);
}

.mini-badge {
  font-size: 11px;
  font-weight: var(--mf-weight-semibold);
}

.mini-hint {
  font-size: 11px;
  color: var(--mf-text-tertiary);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

.card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: var(--mf-space-4);
  border-top: 1px solid var(--mf-border-soft);
  font-size: var(--mf-font-sm);
  font-weight: var(--mf-weight-semibold);
  color: var(--mf-text-primary);
  transition: color var(--mf-duration-fast) ease;
}

.footer-arrow {
  transition: transform var(--mf-duration-fast) var(--mf-ease-spring);
}

.pipeline-card:hover .footer-arrow {
  transform: translateX(4px);
}

.text-emerald { color: #10b981; }
.text-purple { color: #8b5cf6; }
.text-amber { color: #f59e0b; }
.text-rose { color: #f43f5e; }

@media (max-width: 1024px) {
  .pipeline-grid {
    grid-template-columns: 1fr;
    gap: var(--mf-space-4);
  }
  .pipeline-card {
    min-height: auto;
  }
}
</style>
