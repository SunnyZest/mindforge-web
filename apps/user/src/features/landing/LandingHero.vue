<script setup lang="ts">
import { ArrowRight } from '@element-plus/icons-vue'
import { computed } from 'vue'

import { formatToday, greetingFor, relativeDayLabel, useNow } from '@/composables/useNow'
import { useAuthStore } from '@/stores/auth'

import LandingCareCard from './LandingCareCard.vue'
import { useCareWeather } from './useCareWeather'
import { useLandingActions } from './useLandingActions'

const auth = useAuthStore()
const now = useNow()
const { isLoggedIn, start, scrollTo } = useLandingActions()
const { weather } = useCareWeather()

/**
 * 预览里的问候：有昵称才带称呼，未登录只显示「下午好」。
 * ⚠️ 不要回退成「下午好，你」—— 读起来像机器在硬凑称呼。
 */
const previewGreeting = computed(() => {
  const base = greetingFor(now.value)
  const name = auth.displayName.trim()
  return name ? `${base}，${name}` : base
})

const todayText = computed(() => formatToday(now.value))

function dayLabel(offset: number): string {
  const target = new Date(now.value)
  target.setDate(target.getDate() + offset)
  return relativeDayLabel(target, now.value)
}

/** 演示数据里的日期跟着今天走，不写死 12/5、12/8 */
const WORKSPACE_PREVIEW = computed(() => [
  { label: '字节跳动 · 后端开发', meta: '北京 · 一面', tag: dayLabel(1) },
  { label: '阿里巴巴 · Java 工程师', meta: '杭州 · 初筛', tag: dayLabel(3) },
  { label: '腾讯 · 后台开发', meta: '深圳 · 二面', tag: dayLabel(6) },
])
</script>

<template>
  <section class="lp-hero">
    <div class="lp-hero__copy">
      <span v-reveal="{ duration: 520 }" class="lp-eyebrow">
        <span class="lp-eyebrow__dot" />
        AI 求职工作台
        <span class="lp-eyebrow__sep" />
        从简历到 Offer
      </span>

      <h1 v-reveal="{ delay: 90, duration: 620 }" class="lp-title">
        把求职这件事，<br />
        <span>收进一个工作台。</span>
      </h1>

      <p v-reveal="{ delay: 160, duration: 620 }" class="lp-lead">
        简历精修、职位跟进、模拟面试、错题复盘和知识库，共用同一份资料。
        不用在五个工具之间来回粘贴上下文。
      </p>

      <div v-reveal="{ delay: 230, duration: 620 }" class="lp-cta">
        <button type="button" class="lp-btn lp-btn--primary lp-btn--lg" @click="start">
          {{ isLoggedIn ? '进入工作台' : '免费开始' }}
          <el-icon><ArrowRight /></el-icon>
        </button>
        <button type="button" class="lp-btn lp-btn--ghost lp-btn--lg" @click="scrollTo('flow')">
          看它怎么工作
        </button>
      </div>

      <div v-reveal="{ delay: 300, duration: 620 }" class="lp-proof">
        <span>简历 / JD 匹配</span>
        <span>双 AI 交叉出题</span>
        <span>答案可溯源</span>
      </div>

      <p v-reveal="{ delay: 340, duration: 620 }" class="lp-trust">
        数据仅自己可见 · 简历与面试记录不对外公开
      </p>

      <!-- 天气关怀：拿到天气时展示明日天气，拿不到只保留「今天辛苦了」 -->
      <LandingCareCard
        v-reveal="{ delay: 380, duration: 620 }"
        class="lp-hero__care"
        :weather="weather"
      />
    </div>

    <div
      v-reveal="{ delay: 180, duration: 760, beam: true }"
      class="lp-hero__visual"
      aria-hidden="true"
    >
      <!-- 窄屏下预览卡是横向滑动的，必须给个提示，否则用户以为右边被裁掉了 -->
      <p class="lp-hero__hint">左右滑动查看完整界面</p>
      <div class="lp-shot">
        <div class="lp-shot__bar">
          <span class="lp-shot__dots"><i /><i /><i /></span>
          <span class="lp-shot__url">app.mindforge.ai / workspace</span>
          <span class="lp-shot__demo">界面示意 · 示例数据</span>
          <span class="lp-shot__status">AI 已就绪</span>
        </div>
        <div class="lp-shot__body">
          <aside class="lp-shot__side">
            <span class="lp-shot__side-label">工作台</span>
            <span class="lp-shot__item is-active"><i />总览</span>
            <span class="lp-shot__item"><i />我的简历</span>
            <span class="lp-shot__item"><i />目标职位</span>
            <span class="lp-shot__item"><i />模拟面试</span>
            <span class="lp-shot__item"><i />Offer 对比</span>
            <span class="lp-shot__item"><i />知识库</span>
          </aside>
          <div class="lp-shot__canvas">
            <div class="lp-shot__head">
              <span>{{ previewGreeting }}</span>
              <span>{{ todayText }}</span>
            </div>
            <div class="lp-shot__metrics">
              <div><small>在投职位</small><strong>12</strong></div>
              <div><small>面试均分</small><strong>62.0</strong></div>
              <div><small>待攻克</small><strong>2</strong></div>
              <div><small>Offer</small><strong>1</strong></div>
            </div>
            <div class="lp-shot__rows">
              <div v-for="row in WORKSPACE_PREVIEW" :key="row.label" class="lp-shot__row">
                <span class="lp-shot__logo">{{ row.label.charAt(0) }}</span>
                <span class="lp-shot__row-main">
                  <b>{{ row.label }}</b>
                  <small>{{ row.meta }}</small>
                </span>
                <span class="lp-shot__row-tag">{{ row.tag }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>