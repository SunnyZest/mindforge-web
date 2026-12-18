<script setup lang="ts">
import { Cpu, DataLine, Refresh, TrendCharts, Warning } from '@element-plus/icons-vue'
import { computed, onMounted, ref } from 'vue'

import { BizError, formatCount, type AiGuardStatusVO } from '@mindforge/shared'

import { aiGuardApi } from '@/api/ai'
import { useAutoRefresh } from '@/composables/useAutoRefresh'

const loading = ref(false)
const toggling = ref(false)
const status = ref<AiGuardStatusVO | null>(null)

function fail(e: unknown, fallback: string): void {
  ElMessage.error(e instanceof BizError ? e.message : fallback)
}

/** silent = 自动刷新，不闪整页 loading、不弹重复错误 */
async function load(silent = false): Promise<void> {
  if (!silent) loading.value = true
  try {
    status.value = await aiGuardApi.status()
  } catch (e) {
    if (!silent) fail(e, '加载 AI 成本防护状态失败')
  } finally {
    if (!silent) loading.value = false
  }
}

/**
 * 30 秒自动刷新一次。页面长期开着时能自己看到预算逼近上限；
 * 最多刷 120 轮（约 1 小时）后自动停，避免没人看还一直打后端。
 */
const {
  enabled: autoRefresh,
  exhausted,
  resume,
} = useAutoRefresh({
  interval: 30_000,
  maxRounds: 120,
  shouldContinue: () => true,
  onRefresh: () => load(true),
})

onMounted(() => {
  void load()
})

function budgetText(budget: number | null | undefined): string {
  return budget && budget > 0 ? formatCount(budget) : '不限'
}

/** 进度条只接受 0~100；超支显示 100（状态另给 exception） */
function pct(used: number | null | undefined, budget: number | null | undefined): number {
  if (!budget || budget <= 0) return 0
  return Math.min(100, Math.round(((used ?? 0) / budget) * 100))
}

function progressStatus(p: number): 'success' | 'warning' | 'exception' {
  if (p >= 100) return 'exception'
  if (p >= 90) return 'warning'
  return 'success'
}

const modeText = computed(() =>
  status.value?.guardRedisMode === 'DEDICATED'
    ? '独立 guard Redis'
    : '回退主 Redis（有淘汰风险）',
)

async function onToggle(): Promise<void> {
  const current = status.value
  if (!current) return

  const pausing = !current.killSwitch
  toggling.value = true
  try {
    if (pausing) {
      const result = await ElMessageBox.prompt(
        '暂停后所有 AI 调用会立即返回 50302，后台文档认领也会暂停。请填写操作原因（写入审计日志）。',
        '暂停 AI 服务',
        {
          type: 'warning',
          confirmButtonText: '确认暂停',
          cancelButtonText: '取消',
          inputPlaceholder: '例如：发现异常刷量',
          inputValidator: (v: string) => {
            const value = (v || '').trim()
            if (!value) return '请填写操作原因'
            if (value.length > 200) return '原因最长 200 个字符'
            return true
          },
        },
      ).catch(() => null)
      if (!result) return
      status.value = await aiGuardApi.toggle({ enabled: true, reason: result.value.trim() })
      ElMessage.success('已暂停 AI 服务')
    } else {
      const ok = await ElMessageBox.confirm(
        '恢复后所有 AI 功能会立即可用。确定恢复吗？',
        '恢复 AI 服务',
        { type: 'warning', confirmButtonText: '确认恢复', cancelButtonText: '取消' },
      ).catch(() => false)
      if (!ok) return
      status.value = await aiGuardApi.toggle({ enabled: false, reason: '管理员恢复' })
      ElMessage.success('已恢复 AI 服务')
    }
  } catch (e) {
    fail(e, '操作失败')
  } finally {
    toggling.value = false
  }
}
</script>

<template>
  <div v-loading="loading" class="page">
    <header class="page__head">
      <div>
        <h1 class="page__title">AI 成本防护</h1>
        <p class="page__sub">全站 token 预算、分钟级限速、并发与紧急停用</p>
      </div>
      <div class="page__actions">
        <el-switch v-model="autoRefresh" active-text="自动刷新" />
        <el-button :icon="Refresh" :loading="loading" @click="load()">刷新</el-button>
      </div>
    </header>

    <el-alert
      v-if="status?.killSwitch"
      type="error"
      :closable="false"
      show-icon
      title="AI 服务已暂停"
    >
      {{ status.killSwitchReason || '管理员已打开紧急停用开关' }}。恢复前所有 AI 调用返回
      50302，后台文档认领也会暂停。
    </el-alert>
    <el-alert
      v-else-if="status?.guardRedisMode === 'MAIN_FALLBACK'"
      type="warning"
      :closable="false"
      show-icon
      title="guard Redis 未独立部署"
    >
      安全计数器当前回退主 Redis，内存压力下可能被 allkeys-lru 淘汰；建议部署独立
      guard-redis（noeviction）。
    </el-alert>
    <el-alert v-if="exhausted" type="info" :closable="false" show-icon title="自动刷新已暂停">
      已连续刷新较多轮次。
      <el-button link type="primary" @click="resume">继续自动刷新</el-button>
    </el-alert>

    <div class="cards">
      <div class="card mf-glass-card-interactive">
        <div class="card__t">
          <el-icon class="card__icon card__icon--primary"><DataLine /></el-icon>
          今日 Token
        </div>
        <div class="card__n">{{ formatCount(status?.globalTokensUsed ?? 0) }}</div>
        <div class="card__sub mf-glass--chip">
          预算 {{ budgetText(status?.globalTokenBudget) }}
        </div>
        <el-progress
          v-if="(status?.globalTokenBudget ?? 0) > 0"
          :percentage="pct(status?.globalTokensUsed, status?.globalTokenBudget)"
          :status="progressStatus(pct(status?.globalTokensUsed, status?.globalTokenBudget))"
          :show-text="false"
          :stroke-width="6"
        />
      </div>

      <div class="card mf-glass-card-interactive">
        <div class="card__t">
          <el-icon class="card__icon card__icon--purple"><TrendCharts /></el-icon>
          今日调用
        </div>
        <div class="card__n">{{ formatCount(status?.globalCallsUsed ?? 0) }}</div>
        <div class="card__sub mf-glass--chip">
          预算 {{ budgetText(status?.globalCallBudget) }}
        </div>
        <el-progress
          v-if="(status?.globalCallBudget ?? 0) > 0"
          :percentage="pct(status?.globalCallsUsed, status?.globalCallBudget)"
          :status="progressStatus(pct(status?.globalCallsUsed, status?.globalCallBudget))"
          :show-text="false"
          :stroke-width="6"
        />
      </div>

      <div class="card mf-glass-card-interactive">
        <div class="card__t">
          <el-icon class="card__icon card__icon--success"><Cpu /></el-icon>
          单用户 Token 预算
        </div>
        <div class="card__n card__n--text">
          {{ budgetText(status?.perUserTokenBudget) }}
        </div>
        <div class="card__sub mf-glass--chip">每用户每日上限</div>
      </div>

      <div class="card mf-glass-card-interactive">
        <div class="card__t">
          <el-icon class="card__icon card__icon--warning"><Warning /></el-icon>
          当前状态
        </div>
        <div class="card__n card__n--text" :class="{ 'card__n--danger': status?.killSwitch }">
          {{ status?.killSwitch ? '已暂停' : '运行中' }}
        </div>
        <div class="card__sub mf-glass--chip">{{ modeText }}</div>
      </div>
    </div>

    <section class="pane mf-glass-card-interactive">
      <div>
        <h2 class="pane__title">预算使用</h2>
        <p class="pane__note">
          token 预算是「事后记账」：Python 上报后累计，允许少量超支；分钟级限速与单次输入上限负责兜底。
        </p>
      </div>

      <div class="meter">
        <div class="meter__row">
          <span>全站 Token</span>
          <span class="meter__value">
            {{ formatCount(status?.globalTokensUsed ?? 0) }} /
            {{ budgetText(status?.globalTokenBudget) }}
          </span>
        </div>
        <el-progress
          v-if="(status?.globalTokenBudget ?? 0) > 0"
          :percentage="pct(status?.globalTokensUsed, status?.globalTokenBudget)"
          :status="progressStatus(pct(status?.globalTokensUsed, status?.globalTokenBudget))"
          :stroke-width="10"
        />
      </div>

      <div class="meter">
        <div class="meter__row">
          <span>全站调用次数</span>
          <span class="meter__value">
            {{ formatCount(status?.globalCallsUsed ?? 0) }} /
            {{ budgetText(status?.globalCallBudget) }}
          </span>
        </div>
        <el-progress
          v-if="(status?.globalCallBudget ?? 0) > 0"
          :percentage="pct(status?.globalCallsUsed, status?.globalCallBudget)"
          :status="progressStatus(pct(status?.globalCallsUsed, status?.globalCallBudget))"
          :stroke-width="10"
        />
      </div>
    </section>

    <section class="pane mf-glass-card-interactive">
      <div class="pane__head-between">
        <div>
          <h2 class="pane__title">紧急停用</h2>
          <p class="pane__note">
            暂停后所有 AI 调用立即停止，不需要重启服务。操作会写入审计日志。
          </p>
        </div>
        <el-button
          :type="status?.killSwitch ? 'success' : 'danger'"
          :loading="toggling"
          @click="onToggle"
        >
          {{ status?.killSwitch ? '恢复 AI 服务' : '暂停 AI 服务' }}
        </el-button>
      </div>

      <el-descriptions :column="2" border>
        <el-descriptions-item label="防护总开关">
          {{ status?.enabled ? '启用' : '停用（仅 kill switch 生效）' }}
        </el-descriptions-item>
        <el-descriptions-item label="当前状态">
          {{ status?.killSwitch ? '已暂停' : '运行中' }}
        </el-descriptions-item>
        <el-descriptions-item label="guard Redis">{{ modeText }}</el-descriptions-item>
        <el-descriptions-item label="统计日期">{{ status?.day || '-' }}</el-descriptions-item>
        <el-descriptions-item label="全站 Token 预算">
          {{ budgetText(status?.globalTokenBudget) }}
        </el-descriptions-item>
        <el-descriptions-item label="全站调用预算">
          {{ budgetText(status?.globalCallBudget) }}
        </el-descriptions-item>
      </el-descriptions>
    </section>
  </div>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-6);
}

.page__head {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-4);
  align-items: flex-end;
  justify-content: space-between;
  padding-bottom: var(--mf-space-1);
}

.page__title {
  margin: 0 0 var(--mf-space-1);
  font-size: var(--mf-font-xl);
  font-weight: var(--mf-weight-semibold);
  letter-spacing: -0.02em;
}

.page__sub {
  margin: 0;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-tertiary);
  line-height: 1.5;
}

.page__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mf-space-2);
  align-items: center;
}

.cards {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--mf-space-5);
}

@media (width <= 900px) {
  .cards {
    grid-template-columns: repeat(2, 1fr);
  }
}

.card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: var(--mf-space-2);
  padding: var(--mf-space-6) var(--mf-space-4);
  border-radius: var(--mf-radius-lg);
  min-height: 160px;
}

.card__t {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--mf-font-sm);
  font-weight: 500;
  color: var(--mf-text-secondary);
}

.card__icon {
  font-size: 15px;
}

.card__icon--primary {
  color: var(--mf-primary);
}

.card__icon--success {
  color: var(--mf-success);
}

.card__icon--purple {
  color: var(--mf-ai);
}

.card__icon--warning {
  color: var(--mf-warning);
}

.card__n {
  font-size: 32px;
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: -0.03em;
  color: var(--mf-text-primary);
  font-variant-numeric: tabular-nums;
  margin: 2px 0;
}

.card__n--text {
  font-size: 20px;
}

.card__n--danger {
  color: var(--mf-danger-text);
}

.card__sub {
  display: inline-flex;
  align-items: center;
  padding: 3px 12px;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
}

.pane {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-4);
  padding: var(--mf-space-6);
  background-color: var(--mf-glass-card);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-lg);
}

.pane__title {
  margin: 0;
  font-size: var(--mf-font-md);
  font-weight: var(--mf-weight-medium);
  display: flex;
  align-items: center;
  gap: 6px;
}

.pane__note {
  margin: 4px 0 0;
  font-size: var(--mf-font-xs);
  color: var(--mf-text-tertiary);
  line-height: 1.5;
}

.pane__head-between {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--mf-space-3);
  flex-wrap: wrap;
}

.meter {
  display: flex;
  flex-direction: column;
  gap: var(--mf-space-2);
}

.meter__row {
  display: flex;
  justify-content: space-between;
  gap: var(--mf-space-3);
  font-size: var(--mf-font-sm);
  color: var(--mf-text-secondary);
}

.meter__value {
  font-variant-numeric: tabular-nums;
  color: var(--mf-text-primary);
}
</style>