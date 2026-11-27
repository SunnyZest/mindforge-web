<script setup lang="ts">
import { MagicStick } from '@element-plus/icons-vue'
import type { ResumeOptimizeItem } from '@mindforge/shared'
import { watch } from 'vue'
import {
  OPTIMIZE_TARGETS,
  useResumeOptimizeSession,
} from '../composables/useResumeOptimizeSession'
import OptimizeNeedFactList from './OptimizeNeedFactList.vue'
import OptimizeRewriteList from './OptimizeRewriteList.vue'
import ResumeOptimizeProgress from './ResumeOptimizeProgress.vue'

const props = defineProps<{
  resumeId: string
  /** 简历没解析过时置灰 —— 后端会返回 40001「请先解析再优化」 */
  disabled: boolean
  /** 从示例简历首次进入时自动跑一次，省掉再点一下 */
  autoRun?: boolean
}>()

const emit = defineEmits<{
  applyRewrite: [item: ResumeOptimizeItem]
}>()

const {
  target,
  result,
  running,
  elapsed,
  stage,
  progress,
  logs,
  estimatedSeconds,
  appliedSet,
  rewrites,
  needFacts,
  run,
  copy,
  onApply,
} = useResumeOptimizeSession({
  resumeId: props.resumeId,
  onApplyRewrite: (item) => emit('applyRewrite', item),
})

// 只对「从示例简历进入」的首次解析完成触发一次：
// restore() 会先接管已有任务/缓存结果，有缓存时这里不会重复提交。
watch(
  () => props.disabled,
  async (disabled) => {
    if (disabled || !props.autoRun) return
    await new Promise((resolve) => setTimeout(resolve, 600))
    if (!running.value && !result.value) void run()
  },
  { immediate: true },
)
</script>

<template>
  <section class="opt">
    <header class="opt__head">
      <div>
        <h2 class="opt__title">
          AI 优化建议
          <span v-if="result?.needsFactCount" class="opt__badge">
            有 {{ result.needsFactCount }} 处需要你补充事实
          </span>
        </h2>
        <p class="opt__sub">
          已参考全站优秀简历的写法。满意的改写建议可点击「一键采纳到简历」直接替换并导出 PDF。
        </p>
      </div>

      <div class="opt__actions">
        <el-select v-model="target" class="opt__select" :disabled="running">
          <el-option v-for="t in OPTIMIZE_TARGETS" :key="t.value" :label="t.label" :value="t.value" />
        </el-select>
        <el-button
          type="primary"
          :icon="MagicStick"
          :loading="running"
          :disabled="disabled || running"
          @click="run"
        >
          {{ running ? '分析中' : result ? '重新分析' : '开始分析' }}
        </el-button>
      </div>
    </header>

    <!-- 前置条件不满足时说清原因 -->
    <el-alert
      v-if="disabled"
      type="info"
      :closable="false"
      show-icon
      title="需要先解析简历"
      description="AI 优化要基于结构化后的内容做，先点上面的「解析」。"
    />

    <!-- 真实任务进度：阶段与百分比来自后端 SSE，不再使用前端模拟动画 -->
    <ResumeOptimizeProgress
      v-if="running"
      :elapsed="elapsed"
      :stage="stage"
      :progress="progress"
      :logs="logs"
      :estimated-seconds="estimatedSeconds"
    />

    <template v-if="result">
      <!-- 总评 -->
      <div class="overall">
        <p v-if="result.summary" class="overall__text">{{ result.summary }}</p>
        <el-tag v-if="result.cached" size="small" type="info" effect="plain">
          24 小时内已分析过，直接复用结果
        </el-tag>
        <span v-if="result.overallScore !== null" class="overall__score">
          参考分 {{ result.overallScore }}
        </span>
      </div>

      <!-- 亮点 -->
      <div v-if="result.highlights.length" class="block">
        <h3 class="block__label">已经写得不错的地方</h3>
        <ul class="list">
          <li v-for="(h, i) in result.highlights" :key="i">{{ h }}</li>
        </ul>
      </div>

      <!-- 第一组：改写建议子组件 -->
      <OptimizeRewriteList
        :rewrites="rewrites"
        :applied-set="appliedSet"
        @apply="onApply"
        @copy="copy"
      />

      <!-- 第二组：待补事实子组件 -->
      <OptimizeNeedFactList :need-facts="needFacts" />
    </template>

    <el-empty
      v-else-if="!running && !disabled"
      :image-size="70"
      description="点「开始分析」，让 AI 逐条给你建议"
    />
  </section>
</template>

<style scoped>
.opt {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-4);
  padding: var(--mf-space-4) 0;
}

.opt__head {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-3);
  align-items: center;
  justify-content: space-between;
}

.opt__title {
  display: flex;
  gap: var(--mf-space-2);
  align-items: center;
  margin: 0;
  font-size: var(--mf-font-md);
  font-weight: var(--mf-weight-medium);
}

.opt__badge {
  padding: 2px var(--mf-space-2);
  font-size: var(--mf-font-xs);
  font-weight: var(--mf-weight-normal);
  color: var(--mf-warning-text);
  background-color: var(--mf-warning-subtle);
  border-radius: var(--mf-radius-pill);
}

.opt__sub {
  margin: var(--mf-space-1) 0 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-secondary);
}

.opt__actions {
  display: flex;
  gap: var(--mf-space-2);
  align-items: center;
}

.opt__select {
  width: 140px;
}

.overall {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--mf-space-3) var(--mf-space-4);
  background-color: var(--mf-bg-subtle);
  border-radius: var(--mf-radius-md);
}

.overall__text {
  margin: 0;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
}

.overall__score {
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.block {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-2);
}

.block__label {
  margin: 0;
  font-size: var(--mf-font-sm);
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-secondary);
}

.list {
  margin: 0;
  padding-left: var(--mf-space-4);
  font-size: var(--mf-font-sm);
  line-height: 1.7;
  color: var(--mf-text-secondary);
}
</style>
