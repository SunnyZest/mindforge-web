<script setup lang="ts">
import {
  ArrowDown,
  Briefcase,
  ChatDotRound,
  Collection,
  Delete,
  Document,
  HomeFilled,
  Microphone,
  Moon,
  MoreFilled,
  Search,
  Sunny,
  TrendCharts,
  Trophy,
  User,
} from '@element-plus/icons-vue'
import { computed, onMounted, onUnmounted, ref, type Component } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AiTaskGlobalNotice from '@/components/task/AiTaskGlobalNotice.vue'
import AiTaskTopCapsule from '@/components/task/AiTaskTopCapsule.vue'
import { useAiTaskStore } from '@/stores/aiTask'
import { useAuthStore } from '@/stores/auth'
import { useThemeStore } from '@/stores/theme'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const theme = useThemeStore()
const aiTask = useAiTaskStore()

function handleBeforeUnload(e: BeforeUnloadEvent): void {
  if (aiTask.hasRunningTasks) {
    e.preventDefault()
    e.returnValue = '有 AI 任务正在后台执行中，刷新或离开页面将中断结果接收。'
  }
}

onMounted(() => {
  window.addEventListener('beforeunload', handleBeforeUnload)
  // 官网首页是公开页，没有登录态 —— 别在这里打需要鉴权的任务接口
  if (!isLanding.value) {
    void aiTask.fetchActiveTasks()
  }

  if (barRef.value) {
    barHeight.value = Math.round(barRef.value.getBoundingClientRect().height)
    barObserver = new ResizeObserver((entries) => {
      const h = entries[0]?.contentRect.height
      if (h) barHeight.value = Math.round(h)
    })
    barObserver.observe(barRef.value)
  }
})

onUnmounted(() => {
  window.removeEventListener('beforeunload', handleBeforeUnload)
  barObserver?.disconnect()
  barObserver = null
})

/**
 * 图标按名字取。
 * 只 import 用到的那几个 —— `import * as Icons` 会把几百个图标全拉进来，
 * 而 `import *` 基本没法 tree-shake。
 *
 * ⚠️ 加了页面之后**记得来这里补图标** —— 路由里 `icon: 'Xxx'` 写了但这里没有，
 *    表现是「菜单项前面空着」，不会报错。详见下面的 iconOf()。
 */
const ICONS: Record<string, Component> = {
  HomeFilled,
  Document,
  Briefcase,
  Microphone,
  Collection,
  ChatDotRound,
  Search,
  User,
  Trophy,
  // 薪酬测算：走势图正好对上「测算 / 预算」的语义
  TrendCharts,
  // 最近删除：垃圾桶，语义直白
  Delete,
}

/**
 * 从路由 meta 取图标组件。
 *
 * ⚠️ 这个包装不是多余的：`ICONS[name]` 取不到时是 `undefined`，
 *    模板里 `v-if="m.icon"` 直接跳过 —— **图标静默消失，没有任何报错**。
 *    没人会想到「菜单前面空一格」是因为名字拼错了。
 *    所以开发环境显式报一条 error，一眼就能看到。
 *    （管理端的 AdminLayout 里有同一份，那边也踩过：`Key` 漏了没加。）
 */
function iconOf(name: string | undefined): Component | undefined {
  if (!name) return undefined

  const icon = ICONS[name]
  if (!icon && import.meta.env.DEV) {
    console.error(
      `[UserLayout] 菜单图标 "${name}" 不在 ICONS 映射表里，图标不会显示。` +
        ' 请到 @element-plus/icons-vue 里找同名图标并加进 ICONS。',
    )
  }
  return icon
}

/**
 * 顶部菜单：从路由表里挑出带 `title` 的子路由，再按权限过滤。
 *
 * 为什么不手写一份菜单数组：那样权限码要写两遍（路由一遍、菜单一遍），
 * 加页面时容易只改一处 —— 表现就是「地址栏能进，菜单里找不到」。
 */
const menus = computed(() =>
  router
    .getRoutes()
    .filter((r) => r.meta.title && r.name)
    .filter((r) => !r.meta.permission || auth.can(r.meta.permission))
    // 知识搜索已提到顶栏搜索框，不再作为菜单项重复出现
    .filter((r) => r.name !== 'knowledge-search')
    .sort((a, b) => (a.meta.order ?? 99) - (b.meta.order ?? 99))
    .map((r) => ({
      name: String(r.name),
      path: r.path,
      title: r.meta.title as string,
      icon: iconOf(r.meta.icon),
      comingSoon: Boolean(r.meta.comingSoon),
    })),
)

/**
 * 收进「更多」下拉的次要入口。
 *
 * ★ 为什么是**固定名单**而不是「按宽度动态折叠」：
 *   动态折叠要渲染一遍再量宽度，resize 时会闪一下，而且窗口拖动过程中
 *   菜单项会在「显示」和「收进更多」之间反复横跳，很难受。
 *   固定名单在任何宽度下表现一致，也省掉了 ResizeObserver。
 *
 * 进这个名单的判断标准：**不是每天都要点的**。
 *   · 最近删除 —— 低频，且误删后才知道有它
 *   · 个人资料 —— 右上角头像下拉里已经有同一个入口，这里是重复的
 *
 * 知识搜索已经提升为顶栏搜索框，不再走这个名单。
 */
const SECONDARY = new Set(['recycle-bin', 'profile'])

const primaryMenus = computed(() => menus.value.filter((m) => !SECONDARY.has(m.name)))
const moreMenus = computed(() => menus.value.filter((m) => SECONDARY.has(m.name)))

/** 当前路由落在「更多」里时，让「更多」本身高亮 —— 否则用户看不出自己在哪 */
const moreActive = computed(() => moreMenus.value.some((m) => m.path === route.path))

/** 官网首页不需要登录后的顶栏和内容留白 */
const isLanding = computed(() => route.name === 'landing')

/* ========== 顶栏知识搜索 ========== */

const keyword = ref('')
const barRef = ref<HTMLElement | null>(null)
/** 顶栏实际高度：一行 60，两行更高。工作台整屏高度靠它扣减 */
const barHeight = ref(60)
let barObserver: ResizeObserver | null = null

function goSearch(): void {
  const q = keyword.value.trim()
  void router.push({
    name: 'knowledge-search',
    ...(q ? { query: { q } } : {}),
  })
}

async function onMoreCommand(name: string): Promise<void> {
  await router.push({ name })
}

/**
 * 没设头像时 el-avatar 里显示什么。
 *
 * ⚠️ 一定要给回退值：el-avatar 的默认插槽就是「图没设置 / 加载失败」时显示的内容，
 *    留空就是一个空心的灰圈，比放个文字还难看。
 *    用昵称（没昵称用用户名）的首字，中文就是姓、英文就是首字母。
 */
const avatarText = computed(() => (auth.displayName || '?').trim().charAt(0).toUpperCase())

/**
 * 右上角用户菜单的命令分发。
 * ⚠️ 别把 @command 直接绑到 onLogout 上 —— 那样会忽略传进来的命令，
 *    将来加一项（比如「修改密码」）点它也会把人踢下线。
 */
async function onCommand(command: string): Promise<void> {
  if (command === 'logout') {
    await auth.logout()
    await router.replace({ name: 'landing' })
  } else if (command === 'profile') {
    await router.push({ name: 'profile' })
  }
}
</script>

<template>
  <div
    class="layout"
    :class="{ 'layout--landing': isLanding }"
    :style="{ '--mf-bar-height': `${isLanding ? 0 : barHeight}px` }"
  >
    <!-- 全局后台任务完成/失败浮动通知条 -->
    <AiTaskGlobalNotice v-if="!isLanding" />

    <!-- ★ Liquid Glass：顶栏是【玻璃层】—— 浮在内容之上，让背后的渐变透出来。
         玻璃配方（着色 / 模糊 / 无障碍降级）全交给共享的 .mf-glass--edge。
         ⚠️ 别在这儿手写 backdrop-filter —— 手写的那份会漏掉
            prefers-reduced-transparency 降级，无障碍就破了。 -->
    <header v-if="!isLanding" ref="barRef" class="layout__bar mf-glass--edge">
      <div class="layout__brand">
        <span class="layout__logo">M</span>
        <span class="layout__name">MindForge</span>
      </div>

      <nav class="layout__nav">
        <router-link
          v-for="m in primaryMenus"
          :key="m.name"
          :to="m.path"
          class="nav__item"
          :class="{
            'nav__item--active': route.path === m.path,
            'nav__item--soon': m.comingSoon,
          }"
          :title="m.comingSoon ? `${m.title}（建设中）` : m.title"
        >
          <el-icon v-if="m.icon"><component :is="m.icon" /></el-icon>
          <span class="nav__text">{{ m.title }}</span>
          <!-- 未开放的挂一个小圆点，别让人以为是坏了 -->
          <span v-if="m.comingSoon" class="nav__dot" aria-hidden="true" />
        </router-link>

        <!--
          次要入口收在这里，别让顶栏被 11 项挤爆。

          ★ `trigger` 传**数组** ['hover','click'] 而不是单个字符串：
            · hover —— 鼠标移上去就展开，导航类菜单的通行交互
            · click —— 触屏没有 hover，以及习惯点一下的人
            · 键盘 —— ElTooltip 的 triggerKeys 默认是 Enter / NumpadEnter / Space，
              但只有 trigger 里含 'click' 时才会绑定；只写 'hover' 的话键盘用户打不开。
          ★ show/hide-timeout 只对 hover 生效：hide 给 200ms 是为了留出
            「从按钮移到菜单」的那段路程，太短会刚移过去就关掉。
        -->
        <el-dropdown
          v-if="moreMenus.length"
          :trigger="['hover', 'click']"
          :show-timeout="80"
          :hide-timeout="200"
          @command="onMoreCommand"
        >
          <button
            type="button"
            class="nav__item nav__more"
            :class="{ 'nav__item--active': moreActive }"
            title="更多"
          >
            <el-icon><MoreFilled /></el-icon>
            <span class="nav__text">更多</span>
            <el-icon class="nav__caret"><ArrowDown /></el-icon>
          </button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item v-for="m in moreMenus" :key="m.name" :command="m.name">
                {{ m.title }}
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </nav>

      <!-- 知识搜索：常用动作常驻顶栏，不再藏在「更多」里。
           宽屏与品牌同一行，窄屏时导航独占第二行。 -->
      <form
        v-if="auth.can('app:rag:search')"
        class="nav__search"
        role="search"
        @submit.prevent="goSearch"
      >
        <button type="submit" class="nav__search-btn" aria-label="搜索知识库">
          <el-icon><Search /></el-icon>
        </button>
        <input
          v-model="keyword"
          class="nav__search-input"
          type="search"
          placeholder="搜面经、面试题、技术文档"
          aria-label="搜索知识库中的面经、面试题和技术文档"
          title="搜索知识库中的面经、面试题和技术文档"
        />
      </form>

      <div class="layout__actions">
        <!-- 顶栏全局 AI 任务进行中进度胶囊与任务清单 -->
        <AiTaskTopCapsule />

        <!-- 主题切换。图标显示的是「点了会切到哪个」，不是当前状态 ——
             moon 表示「切到深色」，这是这类按钮的通行约定。
             ★ 用原生 title 而不是 el-tooltip：省一个组件 chunk，
               而且加新 EP 组件会触发 Vite 重新优化依赖（助手沙箱里会崩）。 -->
        <button
          type="button"
          class="layout__icon-btn"
          :title="theme.isDark ? '切换到浅色主题' : '切换到深色主题'"
          :aria-label="theme.isDark ? '切换到浅色主题' : '切换到深色主题'"
          @click="theme.toggle()"
        >
          <el-icon><Moon v-if="!theme.isDark" /><Sunny v-else /></el-icon>
        </button>

        <el-dropdown @command="onCommand">
          <span class="layout__user">
            <!--
              头像。src 直接吃后端路径 `/api/app/avatars/{fileId}` ——
              接口公开、每次 302 跳现签的 OSS URL，所以 <img> 能直接加载，不用带 token。
              ⚠️ 用 :src="... || undefined" 而不是空串：el-avatar 只看 src 真假，
                 给空串它会去请求当前页地址，然后渲染成一个「图裂了」的图标。
            -->
            <el-avatar class="layout__avatar" :size="26" :src="auth.user?.avatarUrl || undefined">
              {{ avatarText }}
            </el-avatar>
            <span class="layout__user-text">{{ auth.displayName || '未登录' }}</span>
            <el-icon><ArrowDown /></el-icon>
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="profile">个人资料</el-dropdown-item>
              <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </header>

    <!-- 主区域保持透明 —— 卡片自己就是玻璃，浮在页面渐变上。
         ⚠️ 这里不能再刷一层实色底，否则整页玻璃全被盖住。 -->
    <main class="layout__main" :class="{ 'layout__main--landing': isLanding }">
      <router-view v-slot="{ Component }">
        <transition name="mf-page" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>
  </div>
</template>

<style scoped>
.layout {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.layout--landing {
  overflow-y: auto;
}

.layout__bar {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  gap: 6px var(--mf-space-6);
  align-items: center;
  min-height: 60px;
  padding: 8px var(--mf-space-6);
  border-bottom: 1px solid var(--mf-glass-border-soft);
}

/* ---------- 品牌 ---------- */
.layout__brand {
  display: flex;
  flex: none;
  gap: var(--mf-space-2);
  align-items: center;
}

/* 品牌蓝紫渐变方章 —— 呼应首页与 Agent 视觉语言 */
.layout__logo {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  font-size: 15px;
  font-weight: var(--mf-weight-semibold);
  color: #fff;
  background: linear-gradient(145deg, var(--mf-primary), #6366f1);
  border-radius: 8px;
  box-shadow: 0 2px 8px color-mix(in srgb, var(--mf-primary) 28%, transparent);
}

.layout__name {
  font-size: var(--mf-font-lg);
  font-weight: var(--mf-weight-medium);
  letter-spacing: -0.02em;
}

/* ---------- 导航 ---------- */
.layout__nav {
  display: flex;
  flex: 1 1 640px;
  flex-wrap: wrap;
  gap: 4px var(--mf-space-1);
  align-items: center;
  min-width: 0;
}

.nav__item {
  position: relative;
  display: flex;
  flex: none;
  gap: 6px;
  align-items: center;
  padding: 6px 12px;
  font-size: 14.5px;
  font-weight: var(--mf-weight-medium);
  line-height: 1.35;
  color: color-mix(in srgb, var(--mf-text-primary) 80%, transparent);
  text-decoration: none;
  border: 1px solid transparent;
  border-radius: var(--mf-radius-pill);
  transition:
    background-color var(--mf-duration-fast) var(--mf-ease-out),
    border-color var(--mf-duration-fast) var(--mf-ease-out),
    color var(--mf-duration-fast) var(--mf-ease-out);
}

.nav__item .el-icon {
  font-size: 15px;
}

.nav__item:hover {
  background-color: var(--mf-glass-tint-strong);
  color: var(--mf-text-primary);
}

.nav__item--active {
  font-weight: var(--mf-weight-semibold);
  color: var(--mf-primary-text);
  background-color: var(--mf-primary-subtle);
  border-color: color-mix(in srgb, var(--mf-primary) 20%, transparent);
}

/* 未开放的菜单项：压暗但仍可点（点进去是一页「建设中」的说明，
   比直接禁用更好 —— 禁用的项用户不知道是没做还是没权限） */
.nav__item--soon {
  color: var(--mf-text-tertiary);
}

.nav__dot {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 5px;
  height: 5px;
  background-color: var(--mf-warning);
  border-radius: 50%;
}

/* 「更多」用的是 <button>，得先清掉原生按钮样式再套 .nav__item 的外观 */
.nav__more {
  font-family: inherit;
  font-weight: inherit;
  background: none;
  border: none;
  cursor: pointer;
}

.nav__caret {
  font-size: 12px;
  opacity: 0.55;
}

/* ---------- 顶栏知识搜索 ---------- */
.nav__search {
  display: flex;
  flex: 0 0 clamp(200px, 22vw, 320px);
  gap: 4px;
  align-items: center;
  min-width: 132px;
  height: 32px;
  padding: 0 6px;
  background-color: var(--mf-glass-tint);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-pill);
  transition:
    background-color var(--mf-duration-fast) var(--mf-ease-out),
    border-color var(--mf-duration-fast) var(--mf-ease-out);
}

.nav__search:focus-within {
  background-color: var(--mf-bg-surface);
  border-color: color-mix(in srgb, var(--mf-primary) 35%, transparent);
}

.nav__search-btn {
  display: grid;
  flex: none;
  place-items: center;
  width: 24px;
  height: 24px;
  padding: 0;
  font-size: 14px;
  color: var(--mf-text-tertiary);
  cursor: pointer;
  background: none;
  border: none;
  border-radius: 50%;
  transition: color var(--mf-duration-fast) var(--mf-ease-out);
}

.nav__search-btn:hover {
  color: var(--mf-primary);
}

.nav__search-input {
  flex: 1;
  min-width: 0;
  padding: 0;
  font-family: inherit;
  font-size: 13px;
  color: var(--mf-text-primary);
  background: transparent;
  border: none;
  outline: none;
}

.nav__search-input::placeholder {
  color: var(--mf-text-tertiary);
}

.nav__search-input::-webkit-search-cancel-button {
  -webkit-appearance: none;
}

/* ---------- 右侧 ---------- */
.layout__actions {
  display: flex;
  flex: none;
  gap: var(--mf-space-2);
  align-items: center;
}

/* 圆形玻璃按钮。
   ⚠️ 尺寸写死 32px 是为了「点击热区 ≥ 32px」这个无障碍底线，不是为好看。 */
.layout__icon-btn {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  padding: 0;
  font-size: var(--mf-font-md);
  color: var(--mf-text-secondary);
  cursor: pointer;
  background-color: var(--mf-glass-tint);
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-pill);
  transition:
    background-color var(--mf-duration-fast) var(--mf-ease-out),
    color var(--mf-duration-fast) var(--mf-ease-out),
    transform var(--mf-duration-fast) var(--mf-ease-spring);
}

.layout__icon-btn:hover {
  color: var(--mf-text-primary);
  background-color: var(--mf-glass-tint-strong);
}

.layout__icon-btn:active {
  transform: scale(0.92);
}

/* 键盘可达性：默认 focus ring 在玻璃上很糊，换主色描边 */
.layout__icon-btn:focus-visible {
  outline: 2px solid var(--mf-primary);
  outline-offset: 2px;
}

.layout__user {
  display: flex;
  gap: var(--mf-space-2);
  align-items: center;
  padding: var(--mf-space-1) var(--mf-space-3) var(--mf-space-1) var(--mf-space-1);
  font-size: 14px;
  font-weight: var(--mf-weight-medium);
  color: color-mix(in srgb, var(--mf-text-primary) 84%, transparent);
  cursor: pointer;
  border-radius: var(--mf-radius-pill);
  transition:
    background-color var(--mf-duration-fast) var(--mf-ease-out),
    color var(--mf-duration-fast) var(--mf-ease-out);
}

/*
  头像。默认插槽（首字）用的就是品牌蓝渐变 —— 和左上角的 logo 同一套视觉，
  用户没上传头像时顶栏也不会出现一块突兀的灰色。
  ★ 注意别用 var(--mf-primary) 之类做背景：那是给文字/描边用的语义变量，
    放在渐变里会和 logo 的观感对不上。
*/
.layout__avatar {
  flex: none;
  font-size: 13px;
  color: #fff;
  background: linear-gradient(145deg, var(--mf-primary), #6366f1);
}

/* 昵称太长时截断 —— 预留 line-height 避免 g/y/p/q 等下沉字母被 overflow: hidden 裁掉底部 */
.layout__user-text {
  min-width: 0;
  max-width: 8em;
  line-height: 1.45;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.layout__user:hover {
  color: var(--mf-text-primary);
  background-color: var(--mf-glass-tint-strong);
}

/* ---------- 主区域 ---------- */
.layout__main {
  flex: 1;
  min-height: 0;
  padding: var(--mf-space-6);
  overflow-y: auto;
  background-color: transparent;
}

.layout__main:has(.workspace-page) {
  padding: 0;
  overflow-y: auto;
}

.layout__main--landing {
  padding: 0;
  overflow-y: auto;
}

/* 一行放不下时：品牌与操作在上，导航独占一行；再窄时导航内部继续换行 */
@media (width <= 1700px) {
  .layout__bar {
    display: grid;
    grid-template-areas:
      'brand search actions'
      'nav nav nav';
    grid-template-columns: auto minmax(0, 1fr) auto;
    row-gap: 2px;
    padding: 6px var(--mf-space-6);
  }

  .layout__brand {
    grid-area: brand;
  }

  .layout__nav {
    grid-area: nav;
    flex: none;
    flex-wrap: wrap;
    overflow: visible;
  }

  .nav__search {
    grid-area: search;
    justify-self: start;
    width: clamp(200px, 26vw, 340px);
    margin-left: var(--mf-space-4);
  }

  .layout__actions {
    grid-area: actions;
    justify-self: end;
  }
}

/* 中窄屏：压缩品牌与导航间距，保证核心入口不被挤出视口 */
@media (width <= 1100px) {
  .layout__bar {
    padding: 6px var(--mf-space-4);
  }

  .layout__name,
  .layout__user-text {
    display: none;
  }

  .layout__nav {
    column-gap: 0;
    row-gap: 2px;
  }

  .nav__item {
    padding: 6px 6px;
    font-size: 13px;
  }
}

@media (width <= 900px) {
  .nav__more .nav__text,
  .nav__more .nav__caret {
    display: none;
  }
}

@media (width <= 420px) {
  .nav__search {
    width: 170px;
  }
}

/* 窄屏：隐藏导航文字只留图标，别让顶栏挤爆 */
@media (width <= 720px) {
  .nav__text {
    display: none;
  }

  .layout__name {
    display: none;
  }

  .layout__bar {
    gap: 2px var(--mf-space-3);
    padding: 6px var(--mf-space-4);
  }

  .nav__search {
    flex-basis: 150px;
  }
}

/*
  触屏可达性：工作台顶栏的导航项 / 主题按钮 / 头像菜单在手机上只有 32~36px 高，
  手指点击落点太窄。这里统一补到 44px，鼠标环境下保持原密度。
  ★ 判据是 pointer: coarse 而不是宽度 —— iPad 横屏 1024px 依然是手指操作。
*/
@media (pointer: coarse) {
  .nav__item {
    min-height: 44px;
    padding: 10px 12px;
  }

  .layout__icon-btn {
    width: 44px;
    height: 44px;
  }

  .layout__user {
    min-height: 44px;
    padding-right: var(--mf-space-3);
  }

  .nav__search {
    height: 40px;
  }

  /* 搜索按钮本身是 24px 的圆形图标，扩到 32px 后不会撑开胶囊 */
  .nav__search-btn {
    width: 32px;
    height: 32px;
  }
}

/* 窄屏 + 触屏时导航只剩图标，热区更要给足 */
@media (width <= 720px) and (pointer: coarse) {
  .nav__item {
    min-width: 44px;
    justify-content: center;
    padding: 10px;
  }
}
</style>
