<script setup lang="ts">
import {
  ArrowRight,
  Briefcase,
  Calendar,
  ChatDotRound,
  Collection,
  Document,
  Menu,
  Microphone,
  Moon,
  Sunny,
  TrendCharts,
  Trophy,
} from '@element-plus/icons-vue'
import { computed, onMounted, onUnmounted, ref, type Component } from 'vue'
import { useRouter } from 'vue-router'

import { formatToday, greetingFor, relativeDayLabel, useNow } from '@/composables/useNow'
import { useAuthStore } from '@/stores/auth'
import { useThemeStore } from '@/stores/theme'

const router = useRouter()
const auth = useAuthStore()
const theme = useThemeStore()
const now = useNow()
const mobileMenuOpen = ref(false)
const navRef = ref<HTMLElement | null>(null)

const isLoggedIn = computed(() => auth.isLoggedIn)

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

interface FlowStep {
  index: string
  title: string
  desc: string
  icon: Component
  path: string
}

const FLOW: FlowStep[] = [
  {
    index: '01',
    title: '简历与 JD 对齐',
    desc: '逐段找出表达缺口，保留事实，只改说法。导出 PDF 版式不乱。',
    icon: Document,
    path: '/resumes',
  },
  {
    index: '02',
    title: '投递看板与日历',
    desc: '每个职位的阶段、下一步时间和面试安排都在同一处。',
    icon: Briefcase,
    path: '/jobs',
  },
  {
    index: '03',
    title: '面试前有准备',
    desc: '按岗位出题，双 AI 交叉校验；每道题都能回到知识库原文。',
    icon: Microphone,
    path: '/interviews',
  },
  {
    index: '04',
    title: '复盘到掌握',
    desc: '错题按薄弱点归集，重练到真正会，而不是看一遍答案。',
    icon: TrendCharts,
    path: '/interviews?view=mistakes',
  },
]

const CAPABILITIES: Array<{
  title: string
  desc: string
  icon: Component
  path: string
  tone: 'flow' | 'ai' | 'result'
}> = [
  {
    title: '简历精修',
    desc: '按目标岗位改写项目经历与关键词，避免空泛的「优化」。',
    icon: Document,
    path: '/resumes',
    tone: 'ai',
  },
  {
    title: '模拟面试',
    desc: '技术、行为、综合三类面试，题目结合你的简历和岗位。',
    icon: Microphone,
    path: '/interviews',
    tone: 'ai',
  },
  {
    title: 'Offer 对比',
    desc: '薪酬、技术、品牌、WLB、通勤五维打分，给出可解释的排序。',
    icon: Trophy,
    path: '/offers',
    tone: 'result',
  },
  {
    title: '知识库与搜索',
    desc: '面经、面试题、技术文档集中管理，检索结果带原文出处。',
    icon: Collection,
    path: '/knowledge',
    tone: 'flow',
  },
  {
    title: '面试日历',
    desc: '从邀约截图或邮件里识别时间地点，自动加入日程并提醒。',
    icon: Calendar,
    path: '/jobs?view=calendar',
    tone: 'flow',
  },
  {
    title: '求职助手',
    desc: '基于你的简历、职位和面试记录回答，不用重复交代背景。',
    icon: ChatDotRound,
    path: '/chat',
    tone: 'ai',
  },
]

const PRINCIPLES = [
  {
    title: '一个上下文，贯穿全流程',
    desc: '简历、职位、面试、知识库共用同一份资料。换工具不用重新粘贴背景。',
  },
  {
    title: 'AI 负责准备，你负责决定',
    desc: '建议必须可解释、可追溯。简历改写保留事实，面试答案回到原文。',
  },
  {
    title: '数据只属于你',
    desc: '账号之间数据隔离，简历和面试记录不对外公开。',
  },
]

function start(): void {
  void router.push(isLoggedIn.value ? { name: 'workspace' } : { name: 'register' })
}

function login(): void {
  void router.push({ name: 'login' })
}

function goWorkspace(): void {
  void router.push({ name: 'workspace' })
}

function goPublic(path: string): void {
  void router.push(isLoggedIn.value ? path : { name: 'login', query: { redirect: path } })
}

function scrollTo(id: string): void {
  mobileMenuOpen.value = false
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function onDocumentClick(event: MouseEvent): void {
  if (!mobileMenuOpen.value) return
  const target = event.target as Node | null
  if (target && navRef.value?.contains(target)) return
  mobileMenuOpen.value = false
}

function onDocumentKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && mobileMenuOpen.value) {
    mobileMenuOpen.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', onDocumentClick)
  document.addEventListener('keydown', onDocumentKeydown)
})

onUnmounted(() => {
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onDocumentKeydown)
})
</script>

<template>
  <div class="landing">
    <header ref="navRef" class="lp-nav">
      <a class="lp-brand" href="/" @click.prevent="scrollTo('top')">
        <span class="lp-brand__mark">M</span>
        <span class="lp-brand__name">MindForge</span>
      </a>

      <nav class="lp-nav__links" aria-label="产品导航">
        <button type="button" @click="scrollTo('flow')">求职流程</button>
        <button type="button" @click="scrollTo('capabilities')">功能</button>
        <button type="button" @click="scrollTo('principles')">为什么是它</button>
      </nav>

      <button
        type="button"
        class="lp-nav__toggle"
        :aria-expanded="mobileMenuOpen"
        aria-haspopup="menu"
        aria-controls="lp-mobile-menu"
        :aria-label="mobileMenuOpen ? '收起产品导航' : '打开产品导航'"
        @click="mobileMenuOpen = !mobileMenuOpen"
      >
        <el-icon><Menu /></el-icon>
        菜单
      </button>

      <div class="lp-nav__actions">
        <template v-if="isLoggedIn">
          <button type="button" class="lp-btn lp-btn--ghost" @click="goWorkspace">
            进入工作台
          </button>
        </template>
        <template v-else>
          <button type="button" class="lp-btn lp-btn--ghost" @click="login">登录</button>
          <button type="button" class="lp-btn lp-btn--primary" @click="start">免费开始</button>
        </template>

        <button
          type="button"
          class="lp-icon-btn"
          :title="theme.isDark ? '切换到浅色主题' : '切换到深色主题'"
          :aria-label="theme.isDark ? '切换到浅色主题' : '切换到深色主题'"
          @click="theme.toggle()"
        >
          <el-icon><Sunny v-if="theme.isDark" /><Moon v-else /></el-icon>
        </button>
      </div>

      <div v-if="mobileMenuOpen" id="lp-mobile-menu" class="lp-nav__sheet" role="menu" @click.stop>
        <button type="button" @click="scrollTo('flow')">求职流程</button>
        <button type="button" @click="scrollTo('capabilities')">功能</button>
        <button type="button" @click="scrollTo('principles')">为什么是它</button>
      </div>
    </header>

    <main id="top">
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

      <section id="flow" class="lp-section">
        <header v-reveal="{ duration: 560 }" class="lp-section__head">
          <span class="lp-section__kicker">求职流程</span>
          <h2>从简历到 Offer，一条线走完</h2>
          <p>每一步的数据都来自上一步，不用重复填写，也不会在切换工具时丢掉上下文。</p>
        </header>

        <div class="lp-flow">
          <button
            v-for="step in FLOW"
            :key="step.index"
            v-reveal="{ delay: Number(step.index) * 70, duration: 520 }"
            type="button"
            class="lp-flow__item"
            @click="goPublic(step.path)"
          >
            <span class="lp-flow__index">{{ step.index }}</span>
            <span class="lp-flow__icon"
              ><el-icon><component :is="step.icon" /></el-icon
            ></span>
            <span class="lp-flow__title">{{ step.title }}</span>
            <span class="lp-flow__desc">{{ step.desc }}</span>
            <span class="lp-flow__link">
              了解这一步
              <el-icon><ArrowRight /></el-icon>
            </span>
          </button>
        </div>
      </section>

      <section id="capabilities" class="lp-section">
        <header v-reveal="{ duration: 560 }" class="lp-section__head">
          <span class="lp-section__kicker">功能</span>
          <h2>需要的工具，已经放在一起</h2>
          <p>不是把功能堆在一个页面，而是围绕一次完整的求职过程设计。</p>
        </header>

        <div class="lp-capabilities">
          <button
            v-for="(item, index) in CAPABILITIES"
            :key="item.title"
            v-reveal="{ delay: (index % 3) * 80, duration: 520 }"
            type="button"
            class="lp-capability"
            @click="goPublic(item.path)"
          >
            <span class="lp-capability__icon" :class="`lp-capability__icon--${item.tone}`"
              ><el-icon><component :is="item.icon" /></el-icon
            ></span>
            <span class="lp-capability__body">
              <b>{{ item.title }}</b>
              <small>{{ item.desc }}</small>
            </span>
            <el-icon class="lp-capability__arrow"><ArrowRight /></el-icon>
          </button>
        </div>
      </section>

      <section id="principles" class="lp-section">
        <header v-reveal="{ duration: 560 }" class="lp-section__head">
          <span class="lp-section__kicker">为什么是 MindForge</span>
          <h2>把 AI 用在该用的地方</h2>
        </header>

        <div class="lp-principles">
          <div
            v-for="(item, index) in PRINCIPLES"
            :key="item.title"
            v-reveal="{ delay: index * 90, duration: 520 }"
            class="lp-principle"
          >
            <b>{{ item.title }}</b>
            <p>{{ item.desc }}</p>
          </div>
        </div>
      </section>

      <section class="lp-final">
        <div v-reveal="{ duration: 620 }" class="lp-final__inner">
          <h2>下一次求职，不必从零开始。</h2>
          <p>把资料放进来，让每一步都接着上一步。</p>
          <div class="lp-final__actions">
            <button type="button" class="lp-btn lp-btn--primary lp-btn--lg" @click="start">
              {{ isLoggedIn ? '进入工作台' : '免费开始' }}
            </button>
            <button type="button" class="lp-btn lp-btn--ghost lp-btn--lg" @click="login">
              {{ isLoggedIn ? '切换账号' : '已有账号，登录' }}
            </button>
          </div>
        </div>
      </section>
    </main>

    <footer class="lp-foot">
      <div class="lp-foot__brand">
        <span class="lp-brand__mark lp-brand__mark--sm">M</span>
        <span>MindForge</span>
      </div>
      <p>AI 求职工作台 · 简历、职位、面试、知识库放在同一个地方。</p>
      <span class="lp-foot__copy">© {{ new Date().getFullYear() }} MindForge</span>
    </footer>
  </div>
</template>

<style scoped>
.landing {
  --lp-gutter: clamp(24px, 4vw, 72px);
  --lp-line: color-mix(in srgb, var(--mf-text-primary) 18%, transparent);
  --lp-line-soft: color-mix(in srgb, var(--mf-text-primary) 11%, transparent);
  --lp-panel: color-mix(in srgb, var(--mf-bg-surface) 72%, transparent);
  min-height: 100%;
  color: var(--mf-text-primary);
  background:
    radial-gradient(56% 46% at 6% -4%, var(--mf-ambient-blue), transparent 66%),
    radial-gradient(50% 44% at 96% 104%, var(--mf-ambient-copper), transparent 66%),
    linear-gradient(180deg, var(--mf-bg-page) 0%, var(--mf-bg-page) 54%, var(--mf-bg-subtle) 100%);
}

/* 首屏网格：只在 Hero 区域露出一层极淡的线，给大片留白一点结构感。
   用 mask 往下淡出，避免整页都是格子喧宾夺主。 */
.lp-hero::before {
  position: absolute;
  inset: 0 0 auto;
  height: calc(100vh - 72px);
  pointer-events: none;
  content: '';
  background-image:
    linear-gradient(to right, var(--lp-line-soft) 1px, transparent 1px),
    linear-gradient(to bottom, var(--lp-line-soft) 1px, transparent 1px);
  background-size: 64px 64px;
  mask-image: radial-gradient(70% 60% at 50% 30%, #000 0%, transparent 78%);
}

:global([data-theme='dark']) .landing {
  --lp-line: rgb(255 255 255 / 17%);
  --lp-line-soft: rgb(255 255 255 / 10%);
  --lp-panel: color-mix(in srgb, var(--mf-bg-surface) 84%, #0b0d12);
  background:
    radial-gradient(56% 46% at 6% -4%, var(--mf-ambient-blue), transparent 66%),
    radial-gradient(50% 44% at 96% 104%, var(--mf-ambient-copper), transparent 66%),
    linear-gradient(180deg, var(--mf-bg-page) 0%, var(--mf-bg-page) 58%, var(--mf-bg-page) 100%);
}

/* ---------- 顶栏 ---------- */
.lp-nav {
  position: sticky;
  top: 0;
  z-index: 40;
  display: flex;
  gap: var(--mf-space-6);
  align-items: center;
  width: 100%;
  height: 72px;
  margin: 0 auto;
  padding: 0 var(--lp-gutter);
  background: color-mix(in srgb, var(--mf-bg-page) 84%, transparent);
  border-bottom: 1px solid var(--lp-line-soft);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
}

.lp-brand {
  display: inline-flex;
  flex: none;
  gap: 9px;
  align-items: center;
  color: var(--mf-text-primary);
  text-decoration: none;
}

.lp-brand__mark {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  font-size: 16px;
  font-weight: var(--mf-weight-semibold);
  color: #fff;
  background: var(--mf-primary);
  border-radius: 7px;
}

.lp-brand__mark--sm {
  width: 22px;
  height: 22px;
  font-size: 12px;
}

.lp-brand__name {
  font-size: 17px;
  font-weight: var(--mf-weight-semibold);
  letter-spacing: -0.02em;
}

.lp-nav__links {
  display: flex;
  gap: 2px;
  align-items: center;
}

.lp-nav__links button {
  padding: 8px 13px;
  font-family: inherit;
  font-size: 15px;
  color: var(--mf-text-secondary);
  cursor: pointer;
  background: none;
  border: none;
  border-radius: var(--mf-radius-sm);
  transition:
    color var(--mf-duration-fast) var(--mf-ease-out),
    background-color var(--mf-duration-fast) var(--mf-ease-out);
}

.lp-nav__links button:hover {
  color: var(--mf-text-primary);
  background: var(--mf-bg-subtle);
}

/* 移动端导航入口：窄屏下替代被隐藏的导航链接，避免用户只能一直往下滚 */
.lp-nav__toggle {
  display: none;
  gap: 5px;
  align-items: center;
  flex: none;
  height: 34px;
  padding: 0 11px;
  font-family: inherit;
  font-size: 14px;
  white-space: nowrap;
  color: var(--mf-text-secondary);
  cursor: pointer;
  background: none;
  border: 1px solid var(--lp-line);
  border-radius: var(--mf-radius-pill);
}

.lp-nav__sheet {
  position: absolute;
  top: calc(100% + 8px);
  left: var(--lp-gutter);
  right: var(--lp-gutter);
  z-index: 50;
  display: flex;
  flex-direction: column;
  padding: 6px;
  /* 必须是不透明底：半透明会让背后的 Hero 标题透出来，菜单读不清 */
  background: var(--mf-bg-elevated);
  border: 1px solid var(--lp-line);
  border-radius: var(--mf-radius-md);
  box-shadow: 0 18px 40px rgb(0 0 0 / 18%);
}

.lp-nav__sheet button {
  padding: 12px 14px;
  font-family: inherit;
  font-size: 15px;
  color: var(--mf-text-primary);
  text-align: left;
  cursor: pointer;
  background: none;
  border: none;
  border-radius: var(--mf-radius-sm);
}

.lp-nav__sheet button:hover {
  background: var(--mf-bg-subtle);
}

.lp-nav__actions {
  display: flex;
  flex: none;
  gap: 8px;
  align-items: center;
  margin-left: auto;
}

/* 官网也要能切主题：访客不该为了看浅色先去注册 */
.lp-icon-btn {
  display: grid;
  flex: none;
  place-items: center;
  width: 36px;
  height: 36px;
  padding: 0;
  font-size: 16px;
  color: var(--mf-text-secondary);
  cursor: pointer;
  background: none;
  border: 1px solid var(--lp-line);
  border-radius: 50%;
  transition:
    color var(--mf-duration-fast) var(--mf-ease-out),
    border-color var(--mf-duration-fast) var(--mf-ease-out);
}

.lp-icon-btn:hover {
  color: var(--mf-text-primary);
  border-color: var(--mf-text-tertiary);
}

.lp-icon-btn:focus-visible {
  outline: 2px solid var(--mf-primary);
  outline-offset: 2px;
}

.lp-btn {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  justify-content: center;
  height: 38px;
  padding: 0 17px;
  font-family: inherit;
  font-size: 15px;
  font-weight: var(--mf-weight-medium);
  white-space: nowrap;
  cursor: pointer;
  border-radius: var(--mf-radius-md);
  transition:
    background-color var(--mf-duration-fast) var(--mf-ease-out),
    border-color var(--mf-duration-fast) var(--mf-ease-out),
    color var(--mf-duration-fast) var(--mf-ease-out);
}

.lp-btn--ghost {
  color: var(--mf-text-secondary);
  background: transparent;
  border: 1px solid var(--lp-line);
}

.lp-btn--ghost:hover {
  color: var(--mf-text-primary);
  background: var(--mf-bg-subtle);
}

.lp-btn:focus-visible,
.lp-nav__links button:focus-visible,
.lp-nav__toggle:focus-visible {
  outline: 2px solid var(--mf-primary);
  outline-offset: 2px;
}

.lp-btn--primary {
  color: var(--mf-text-inverse);
  background: var(--mf-text-primary);
  border: 1px solid transparent;
}

.lp-btn--primary:hover {
  background: color-mix(in srgb, var(--mf-text-primary) 88%, var(--mf-primary));
}

.lp-btn--lg {
  height: 48px;
  padding: 0 24px;
  font-size: 16px;
}

/* ---------- Hero ---------- */
.lp-hero {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 0.94fr) minmax(0, 1.06fr);
  gap: clamp(40px, 4vw, 72px);
  align-items: center;
  width: 100%;
  margin: 0 auto;
  min-height: calc(100vh - 72px);
  min-height: calc(100dvh - 72px);
  padding: clamp(32px, 4vh, 56px) var(--lp-gutter) clamp(28px, 3.4vh, 44px);
}

/* 1200–1400 是笔记本最常见的宽度：让文案多占一点，预览别压过标题 */
@media (width >= 1200px) and (width <= 1400px) {
  .lp-hero {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: clamp(32px, 3vw, 48px);
  }
}

.lp-hero__copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
  position: relative;
  z-index: 1;
}

.lp-hero__visual {
  position: relative;
  z-index: 1;
  min-width: 0;
}

/* 默认隐藏：桌面端预览卡完整展示，不需要滑动提示 */
.lp-hero__hint {
  display: none;
  margin: 0 0 10px;
  font-size: 12.5px;
  color: var(--mf-text-tertiary);
}

.lp-eyebrow {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  padding: 8px 16px;
  font-size: 14px;
  color: var(--mf-text-secondary);
  border: 1px solid var(--lp-line);
  border-radius: var(--mf-radius-pill);
}

.lp-eyebrow__dot {
  width: 6px;
  height: 6px;
  background: var(--mf-accent);
  border-radius: 50%;
}

.lp-eyebrow__sep {
  width: 1px;
  height: 10px;
  background: var(--lp-line);
}

.lp-title {
  margin: 26px 0 22px;
  /* 固定两行：字号跟着视口收缩，避免中等屏把「工作台」再挤到第三行 */
  font-size: clamp(48px, 4.5vw, 80px);
  font-weight: var(--mf-weight-semibold);
  line-height: 1.06;
  /* 中文标题不需要英文那种紧字距，过紧会显得字挤在一起 */
  letter-spacing: -0.02em;
  white-space: nowrap;
}

.lp-title span {
  color: color-mix(in srgb, var(--mf-primary-text) 92%, var(--mf-text-primary));
}

.lp-lead {
  max-width: 560px;
  margin: 0 0 32px;
  font-size: 18.5px;
  line-height: 1.72;
  color: var(--mf-text-secondary);
}

.lp-cta {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.lp-proof {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  margin-top: 30px;
  font-size: 14px;
  color: var(--mf-text-secondary);
}

.lp-proof span::before {
  display: inline-block;
  width: 4px;
  height: 4px;
  margin-right: 7px;
  vertical-align: middle;
  content: '';
  background: var(--mf-text-tertiary);
  border-radius: 50%;
  opacity: 0.6;
}

.lp-trust {
  margin: 12px 0 0;
  font-size: 13px;
  color: var(--mf-text-tertiary);
}

/* ---------- Hero 预览 ---------- */
.lp-shot {
  overflow: hidden;
  background: var(--lp-panel);
  border: 1px solid var(--lp-line);
  border-radius: 18px;
  box-shadow:
    0 44px 110px rgb(0 0 0 / 24%),
    0 2px 0 rgb(255 255 255 / 8%) inset;
}

.lp-shot__bar {
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 12px 16px;
  background: color-mix(in srgb, var(--mf-bg-surface) 60%, transparent);
  border-bottom: 1px solid var(--lp-line-soft);
}

.lp-shot__dots {
  display: inline-flex;
  gap: 5px;
}

.lp-shot__dots i {
  width: 7px;
  height: 7px;
  background: var(--mf-border-strong);
  border-radius: 50%;
}

.lp-shot__url {
  flex: 1;
  font-size: 13px;
  color: var(--mf-text-tertiary);
  text-align: center;
}

.lp-shot__demo {
  flex: none;
  padding: 2px 8px;
  font-size: 12px;
  color: var(--mf-text-tertiary);
  border: 1px solid var(--lp-line-soft);
  border-radius: var(--mf-radius-pill);
}

.lp-shot__status {
  display: inline-flex;
  gap: 5px;
  align-items: center;
  font-size: 12.5px;
  color: var(--mf-accent-text);
}

.lp-shot__status::before {
  width: 5px;
  height: 5px;
  content: '';
  background: var(--mf-accent);
  border-radius: 50%;
}

.lp-shot__body {
  display: grid;
  grid-template-columns: 190px minmax(0, 1fr);
  min-height: 0;
}

.lp-shot__side {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: 12px 9px;
  background: color-mix(in srgb, var(--mf-bg-page) 60%, transparent);
  border-right: 1px solid var(--lp-line-soft);
}

.lp-shot__side-label {
  padding: 0 8px 9px;
  font-size: 12px;
  color: var(--mf-text-tertiary);
  letter-spacing: 0.08em;
}

.lp-shot__item {
  display: flex;
  gap: 7px;
  align-items: center;
  padding: 9px 10px;
  font-size: 14px;
  color: var(--mf-text-secondary);
  border-radius: 6px;
}

.lp-shot__item i {
  width: 9px;
  height: 9px;
  background: var(--mf-border);
  border-radius: 3px;
}

.lp-shot__item.is-active {
  color: var(--mf-primary-text);
  background: var(--mf-primary-subtle);
}

.lp-shot__canvas {
  display: flex;
  flex-direction: column;
  padding: 22px 24px;
}

.lp-shot__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 12px;
  font-size: 16px;
  font-weight: var(--mf-weight-medium);
  border-bottom: 1px solid var(--lp-line-soft);
}

.lp-shot__head span:last-child {
  font-size: 12.5px;
  font-weight: var(--mf-weight-normal);
  color: var(--mf-text-tertiary);
}

.lp-shot__metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  border-bottom: 1px solid var(--lp-line-soft);
}

.lp-shot__metrics div {
  padding: 13px 12px;
  border-left: 1px solid var(--lp-line-soft);
}

.lp-shot__metrics div:first-child {
  padding-left: 0;
  border-left: none;
}

.lp-shot__metrics small {
  display: block;
  font-size: 12.5px;
  color: var(--mf-text-tertiary);
}

.lp-shot__metrics strong {
  display: block;
  margin-top: 3px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 29px;
  font-weight: var(--mf-weight-semibold);
  letter-spacing: -0.02em;
}

.lp-shot__rows {
  flex: 1;
  padding-top: 4px;
}

.lp-shot__row {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid var(--lp-line-soft);
}

.lp-shot__row:last-child {
  border-bottom: none;
}

.lp-shot__logo {
  display: grid;
  flex: none;
  place-items: center;
  width: 28px;
  height: 28px;
  font-size: 12.5px;
  color: var(--mf-text-secondary);
  background: var(--mf-bg-subtle);
  border-radius: 6px;
}

.lp-shot__row-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.lp-shot__row-main b {
  overflow: hidden;
  font-size: 14.5px;
  font-weight: var(--mf-weight-medium);
  white-space: nowrap;
  text-overflow: ellipsis;
}

.lp-shot__row-main small {
  font-size: 12.5px;
  color: var(--mf-text-tertiary);
}

.lp-shot__row-tag {
  flex: none;
  font-size: 12.5px;
  color: var(--mf-accent-text);
}

/* ---------- 通用区块 ---------- */
.lp-section {
  width: 100%;
  margin: 0 auto;
  padding: clamp(64px, 9vh, 104px) var(--lp-gutter);
  border-top: 1px solid var(--lp-line-soft);
}

/* 固定顶栏会盖住锚点目标，滚动定位时留出导航高度 */
#flow,
#capabilities,
#principles {
  scroll-margin-top: 88px;
}

.lp-section__head {
  max-width: 760px;
  margin-bottom: clamp(32px, 4.5vh, 48px);
}

.lp-section__kicker {
  display: block;
  margin-bottom: 12px;
  font-size: 14px;
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-secondary);
  /* 中英混排的小标题不做全大写：会把 MindForge 变成 MINDFORGE，很突兀 */
  letter-spacing: 0.04em;
}

.lp-section__head h2,
.lp-final h2 {
  margin: 0 0 12px;
  font-size: clamp(32px, 3vw, 46px);
  font-weight: var(--mf-weight-semibold);
  letter-spacing: -0.03em;
  line-height: 1.2;
}

.lp-section__head p {
  margin: 0;
  font-size: 17px;
  line-height: 1.75;
  color: var(--mf-text-secondary);
}

/* ---------- 流程 ---------- */
.lp-flow {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  border-top: 1px solid var(--lp-line);
}

.lp-flow__item {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-start;
  padding: 28px 24px 24px;
  font-family: inherit;
  font-size: inherit;
  color: inherit;
  text-align: left;
  cursor: pointer;
  background: transparent;
  border: none;
  border-left: 1px solid var(--lp-line-soft);
  transition: background-color var(--mf-duration-fast) var(--mf-ease-out);
}

.lp-flow__item:first-child {
  padding-left: 0;
  border-left: none;
}

.lp-flow__item:hover {
  background: color-mix(in srgb, var(--mf-text-primary) 3%, transparent);
}

.lp-flow__index {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12.5px;
  color: var(--mf-text-tertiary);
}

.lp-flow__icon {
  margin: 6px 0 3px;
  font-size: 22px;
  color: var(--mf-text-tertiary);
}

.lp-flow__title {
  font-size: 18px;
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-primary);
}

.lp-flow__desc {
  font-size: 15px;
  line-height: 1.65;
  color: var(--mf-text-secondary);
}

.lp-flow__link {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  margin-top: 14px;
  font-size: 14px;
  color: var(--mf-text-tertiary);
}

.lp-flow__item:hover .lp-flow__link {
  color: var(--mf-text-primary);
}

/* ---------- 功能 ---------- */
.lp-capabilities {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0 clamp(24px, 3vw, 40px);
}

.lp-capability {
  display: flex;
  gap: 16px;
  align-items: flex-start;
  padding: 26px 0;
  font-family: inherit;
  font-size: inherit;
  color: inherit;
  text-align: left;
  cursor: pointer;
  background: transparent;
  border: none;
  border-top: 1px solid var(--lp-line-soft);
  border-radius: var(--mf-radius-sm);
  transition:
    background-color var(--mf-duration-fast) var(--mf-ease-out),
    transform var(--mf-duration-fast) var(--mf-ease-out);
}

.lp-capability:hover,
.lp-capability:focus-visible {
  background: color-mix(in srgb, var(--mf-text-primary) 3%, transparent);
  transform: translateY(-2px);
}

.lp-capability:focus-visible {
  outline: 2px solid var(--mf-primary);
  outline-offset: -2px;
}

.lp-capability__icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 38px;
  height: 38px;
  font-size: 18px;
  color: var(--mf-text-tertiary);
  background: var(--mf-bg-subtle);
  border-radius: var(--mf-radius-sm);
  transition:
    color var(--mf-duration-fast) var(--mf-ease-out),
    background-color var(--mf-duration-fast) var(--mf-ease-out);
}

.lp-capability__icon--flow {
  color: var(--mf-primary-text);
  background: var(--mf-primary-subtle);
}

.lp-capability__icon--ai {
  color: var(--mf-ai-text);
  background: var(--mf-ai-subtle);
}

.lp-capability__icon--result {
  color: var(--mf-accent-text);
  background: var(--mf-accent-subtle);
}

.lp-capability:hover .lp-capability__icon,
.lp-capability:focus-visible .lp-capability__icon {
  color: var(--mf-primary-text);
  background: var(--mf-primary-subtle);
}

.lp-capability:hover .lp-capability__icon--ai,
.lp-capability:focus-visible .lp-capability__icon--ai {
  color: var(--mf-ai-text);
  background: var(--mf-ai-subtle);
}

.lp-capability:hover .lp-capability__icon--result,
.lp-capability:focus-visible .lp-capability__icon--result {
  color: var(--mf-accent-text);
  background: var(--mf-accent-subtle);
}

.lp-capability__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.lp-capability__body b {
  font-size: 17px;
  font-weight: var(--mf-weight-medium);
}

.lp-capability__body small {
  font-size: 15px;
  line-height: 1.65;
  color: var(--mf-text-secondary);
}

.lp-capability__arrow {
  flex: none;
  margin-top: 2px;
  color: var(--mf-text-tertiary);
  /* 常显但压低存在感：触屏没有 hover，箭头不能只在鼠标悬停时出现 */
  opacity: 0.45;
  transition:
    opacity var(--mf-duration-fast) var(--mf-ease-out),
    transform var(--mf-duration-fast) var(--mf-ease-out);
}

.lp-capability:hover .lp-capability__arrow,
.lp-capability:focus-visible .lp-capability__arrow {
  opacity: 1;
  transform: translateX(2px);
}

.lp-principles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0 clamp(24px, 4vw, 56px);
}

.lp-principle {
  padding: 26px 0;
  border-top: 1px solid var(--lp-line);
}

.lp-principle b {
  display: block;
  margin-bottom: 7px;
  font-size: 18px;
  font-weight: var(--mf-weight-medium);
}

.lp-principle p {
  margin: 0;
  font-size: 15px;
  line-height: 1.7;
  color: var(--mf-text-secondary);
}

/* ---------- 尾部 CTA ---------- */
.lp-final {
  width: 100%;
  margin: 0 auto;
  padding: clamp(64px, 9vh, 104px) var(--lp-gutter);
  border-top: 1px solid var(--lp-line-soft);
}

.lp-final__inner {
  padding: clamp(40px, 6vh, 64px) clamp(28px, 4vw, 56px);
  text-align: left;
  background:
    radial-gradient(
      60% 120% at 0% 0%,
      color-mix(in srgb, var(--mf-accent) 10%, transparent),
      transparent 62%
    ),
    var(--lp-panel);
  border: 1px solid var(--lp-line);
  border-radius: 14px;
}

.lp-final p {
  margin: 0 0 22px;
  font-size: 17px;
  color: var(--mf-text-secondary);
}

.lp-final__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

/* ---------- 页脚 ---------- */
.lp-foot {
  display: flex;
  flex-wrap: wrap;
  gap: 12px var(--mf-space-6);
  align-items: center;
  width: 100%;
  margin: 0 auto;
  padding: 28px var(--lp-gutter) 44px;
  font-size: 14px;
  color: var(--mf-text-tertiary);
  border-top: 1px solid var(--lp-line-soft);
}

.lp-foot__brand {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  font-size: 14px;
  font-weight: var(--mf-weight-medium);
  color: var(--mf-text-secondary);
}

.lp-foot p {
  margin: 0;
}

.lp-foot__copy {
  margin-left: auto;
}

/* ---------- 响应式 ---------- */
@media (width <= 1000px) {
  .lp-hero {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--mf-space-8);
    min-height: 0;
    padding-top: clamp(40px, 6vh, 64px);
  }

  .lp-hero__visual {
    max-width: 680px;
  }

  .lp-flow {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .lp-flow__item:nth-child(3) {
    padding-left: 0;
    border-left: none;
    border-top: 1px solid var(--lp-line-soft);
  }

  .lp-flow__item:nth-child(4) {
    border-top: 1px solid var(--lp-line-soft);
  }

  .lp-capabilities {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (width <= 720px) {
  .lp-nav {
    position: relative;
    flex-wrap: wrap;
    gap: 6px 8px;
    height: auto;
    padding: 10px var(--lp-gutter) 12px;
  }

  .lp-nav__links {
    display: none;
  }

  .lp-nav__toggle {
    display: inline-flex;
  }

  /*
    窄屏顶栏排成【两行】而不是让浏览器自然折行 —— 自然折行的结果很随机：
    菜单被甩到右边独占一行、登录和免费开始孤零零挂在第二行左边。

    第一行：品牌 ───────── 主题 · 菜单
    第二行：登录 / 免费开始（各占一半，拇指好按）

    ★ 用 display: contents 把 actions 拆开，让里面的按钮直接参与顶栏的 flex 排布；
       不这么做就只能整块换行，主题按钮会跟着掉到第二行。
  */
  .lp-brand {
    flex: none;
    min-height: 44px;
    margin-right: auto;
  }

  .lp-nav__actions {
    display: contents;
  }

  .lp-icon-btn {
    order: 1;
  }

  .lp-nav__toggle {
    order: 2;
  }

  .lp-nav__actions .lp-btn {
    order: 3;
    flex: 1 1 calc(50% - 4px);
    padding: 0 15px;
    font-size: 14.5px;
  }

  .lp-hero {
    padding: 40px var(--lp-gutter) 52px;
  }

  .lp-hero__visual {
    /* 预览卡按手机宽度等比缩放，而不是把内部栅格压扁 */
    overflow-x: auto;
    overflow-y: hidden;
    margin-right: calc(var(--lp-gutter) * -1);
    padding-right: var(--lp-gutter);
    /*
      滚动容器要有「还有内容」的暗示：右侧一条渐隐遮罩 + 一行提示。
      不加的话，用户看到卡片被切断会以为是排版 bug，而不是可以滑动。
      ★ 遮罩画在容器自身的背景上（background-attachment 默认是 scroll），
         背景固定在容器上、不随内容滚动，滑到哪都看得见。
    */
    background: linear-gradient(
        to left,
        color-mix(in srgb, var(--mf-bg-page) 92%, transparent) 0,
        transparent 32px
      )
      right / 32px 100% no-repeat;
  }

  .lp-hero__hint {
    display: block;
    padding-right: var(--lp-gutter);
  }

  .lp-shot {
    min-width: 640px;
  }

  .lp-title {
    font-size: clamp(32px, 9vw, 46px);
    white-space: normal;
  }

  /* 小标题允许换行，但按词组断开，避免「一起」被拆到两行 */
  .lp-section__head h2,
  .lp-final h2 {
    font-size: clamp(26px, 7.4vw, 34px);
    text-wrap: balance;
  }

  .lp-lead {
    font-size: 16.5px;
  }

  .lp-trust {
    font-size: 12.5px;
  }

  .lp-section,
  .lp-final {
    padding-right: var(--lp-gutter);
    padding-left: var(--lp-gutter);
  }

  .lp-capabilities,
  .lp-principles {
    grid-template-columns: minmax(0, 1fr);
  }

  .lp-foot__copy {
    margin-left: 0;
  }
}

@media (width <= 480px) {
  .lp-flow {
    grid-template-columns: minmax(0, 1fr);
  }

  .lp-flow__item,
  .lp-flow__item:nth-child(3) {
    padding: 16px 0;
    border-left: none;
    border-top: 1px solid var(--lp-line-soft);
  }

  .lp-flow__item:first-child {
    border-top: none;
  }

  .lp-proof {
    gap: 12px;
  }
}

/*
  触屏可达性：鼠标下保持 Linear 式的紧凑密度，手指操作时把热区补到 44px。
  38px 的按钮鼠标点没问题，手指点会明显发虚 —— 落点精度差一截。
  ★ 条件里带 pointer: coarse，而不是只看宽度：iPad 横屏 1024px 依然是手指操作。
*/
@media (width <= 720px), (pointer: coarse) {
  .lp-btn {
    height: 44px;
    padding: 0 18px;
  }

  .lp-btn--lg {
    height: 50px;
    padding: 0 24px;
  }

  .lp-nav__toggle {
    height: 44px;
    padding: 0 14px;
  }

  .lp-icon-btn {
    width: 44px;
    height: 44px;
  }

  .lp-nav__links button {
    min-height: 44px;
    padding: 12px 14px;
  }

  .lp-nav__sheet button {
    min-height: 44px;
  }

  /* 品牌是回顶部的入口，整块给足高度，别只让文字那 20px 可点 */
  .lp-brand {
    min-height: 44px;
  }
}
</style>
