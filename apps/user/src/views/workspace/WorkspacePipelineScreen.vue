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
        <div class="screen-tag">01 · 核心链路 (PIPELINE)</div>
        <h2 class="screen-title">求职核心链路演播厅</h2>
        <p class="screen-desc">
          循序渐进构建求职飞轮，每一步环环相扣，面试通过率显著提升
        </p>
      </div>
      <div class="screen-tip">
        <span>STAGE 01 — 03</span>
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
        <div class="card-glow-line" />
        <div class="card-content">
          <div class="step-badge">STAGE 01 · 基础底座</div>
          <div class="step-icon">
            <el-icon><Document /></el-icon>
          </div>
          <h3 class="card-heading">简历中心 & AI 精修</h3>
          <p class="card-summary">
            深度解析 PDF/Word，AI 逐段量化改写建议，支持 A4 排版导出求职级简历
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
            <div class="mini-row">
              <span class="mini-label">STAR 表达诊断</span>
              <span class="mini-hint">AI 逐段给出量化改写建议</span>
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
        <div class="card-glow-line" />
        <div class="card-content">
          <div class="step-badge">STAGE 02 · 需求拆解</div>
          <div class="step-icon">
            <el-icon><Briefcase /></el-icon>
          </div>
          <h3 class="card-heading">目标职位 & 投递看板</h3>
          <p class="card-summary">
            一键录入 JD 智能提炼考核画像，8 阶段全流程投递看板 CRM 与日程管理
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
            <div class="mini-row">
              <span class="mini-label">硬技能匹配度</span>
              <span class="mini-hint">结合简历与 JD 计算匹配度</span>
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
        <div class="card-glow-line" />
        <div class="card-content">
          <div class="step-badge">STAGE 03 · 实战演练</div>
          <div class="step-icon">
            <el-icon><Microphone /></el-icon>
          </div>
          <h3 class="card-heading">模拟面试 & 错题复盘</h3>
          <p class="card-summary">
            结合简历与 JD 靶向命题，多轮追问拟真压力面，错题智能归集单题攻关
          </p>

          <!-- 拟真微预览组件填充 -->
          <div class="mini-panel">
            <div class="mini-row">
              <span class="mini-label">靶向面试题库</span>
              <span class="mini-badge text-amber">多维动态追问</span>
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
  padding: 3px 10px;
  background: rgba(59, 130, 246, 0.1);
  border: 1px solid rgba(59, 130, 246, 0.25);
  border-radius: var(--mf-radius-pill);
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

.screen-tip {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

/* 3 张大卡片网格 */
.pipeline-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--mf-space-6);
}

.pipeline-card {
  position: relative;
  background: color-mix(in srgb, var(--mf-bg-surface) 42%, transparent);
  border: 1px solid color-mix(in srgb, var(--mf-border) 35%, transparent);
  border-radius: var(--mf-radius-xl);
  padding: var(--mf-space-6);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  cursor: pointer;
  overflow: hidden;
  transition: all var(--mf-duration-fast) var(--mf-ease-out);
  min-height: 360px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.03);
}

.pipeline-card:hover {
  border-color: var(--mf-border-strong);
  transform: translateY(-4px);
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.06);
}

.card-glow-line {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2.5px;
  opacity: 0;
  transition: opacity var(--mf-duration-fast) ease;
}

.pipeline-card:hover .card-glow-line {
  opacity: 1;
}

.card-blue .card-glow-line { background: #3b82f6; }
.card-purple .card-glow-line { background: #8b5cf6; }
.card-amber .card-glow-line { background: #f59e0b; }

.step-badge {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px;
  font-weight: var(--mf-weight-semibold);
  color: var(--mf-text-tertiary);
  margin-bottom: var(--mf-space-3);
  letter-spacing: 0.04em;
}

.step-icon {
  width: 44px;
  height: 44px;
  border-radius: var(--mf-radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  margin-bottom: var(--mf-space-4);
  transition: transform var(--mf-duration-fast) var(--mf-ease-spring);
}

.pipeline-card:hover .step-icon {
  transform: scale(1.08) rotate(3deg);
}

.card-blue .step-icon {
  background: rgba(59, 130, 246, 0.14);
  color: #3b82f6;
}

.card-purple .step-icon {
  background: rgba(139, 92, 246, 0.14);
  color: #8b5cf6;
}

.card-amber .step-icon {
  background: rgba(245, 158, 11, 0.14);
  color: #f59e0b;
}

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

/* 拟真小卡片填充：淡化卡片，增强融合度 */
.mini-panel {
  background: color-mix(in srgb, var(--mf-bg-surface) 35%, transparent);
  border: 1px solid color-mix(in srgb, var(--mf-border) 25%, transparent);
  border-radius: var(--mf-radius-md);
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: var(--mf-space-4);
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
  border-top: 1px solid color-mix(in srgb, var(--mf-border) 30%, transparent);
  font-size: var(--mf-font-sm);
  font-weight: var(--mf-weight-semibold);
  color: var(--mf-text-primary);
  transition: color var(--mf-duration-fast) ease;
}

.footer-arrow {
  transition: transform var(--mf-duration-fast) var(--mf-ease-spring);
}

.pipeline-card:hover .card-footer {
  color: var(--mf-primary);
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
