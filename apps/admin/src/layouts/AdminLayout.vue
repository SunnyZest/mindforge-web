<script setup lang="ts">
import {
  ArrowDown,
  Bell,
  Brush,
  Collection,
  Connection,
  Cpu,
  Document,
  EditPen,
  Key,
  Moon,
  Odometer,
  Sunny,
  Tickets,
  Timer,
  TrendCharts,
  User,
  Warning,
} from '@element-plus/icons-vue'
import { computed, onMounted, onUnmounted, ref, watch, type Component } from 'vue'
import { isNavigationFailure, NavigationFailureType, useRoute, useRouter } from 'vue-router'

import { alertApi } from '@/api/alert'
import AdminSessionDialog from '@/features/user/components/AdminSessionDialog.vue'
import ChangePasswordDialog from '@/features/user/components/ChangePasswordDialog.vue'
import { useAuthStore } from '@/stores/auth'
import { useThemeStore } from '@/stores/theme'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const theme = useThemeStore()

/**
 * 图标按名字取。
 *
 * 只 import 用到的那几个，而不是 `import * as Icons from '@element-plus/icons-vue'` ——
 * 后者会把几百个图标全拉进来（`import *` 基本没法 tree-shake）。
 *
 * ⚠️ 加了页面之后**记得来这里补图标** —— 路由里 `icon: 'Xxx'` 写了但这里没有，
 *    表现是「菜单项前面空着」，不会报错。详见下面的 iconOf()。
 */
const ICONS: Record<string, Component> = {
  Odometer,
  User,
  Key,
  Brush,
  Collection,
  Connection,
  Document,
  Cpu,
  Tickets,
  EditPen,
  Timer,
  TrendCharts,
  Bell,
  Warning,
}

/**
 * 从路由 meta 取图标组件。
 *
 * ⚠️ 这个包装不是多余的：`ICONS[name]` 取不到时是 `undefined`，
 *    模板里 `v-if="m.icon"` 直接跳过 —— **图标静默消失，没有任何报错**。
 *    没人会想到「菜单前面空一格」是因为名字拼错了。
 *    所以开发环境显式报一条 error，一眼就能看到。
 */
function iconOf(name: string | undefined): Component | undefined {
  if (!name) return undefined

  const icon = ICONS[name]
  if (!icon && import.meta.env.DEV) {
    console.error(
      `[AdminLayout] 菜单图标 "${name}" 不在 ICONS 映射表里，图标不会显示。` +
        ' 请到 @element-plus/icons-vue 里找同名图标并加进 ICONS。',
    )
  }
  return icon
}

/**
 * 侧边栏菜单：从路由表里挑出带 `title` 的子路由，再按权限过滤。
 *
 * <b>为什么不手写一份菜单数组</b>：那样权限码要写两遍（路由里一遍、菜单里一遍），
 * 加页面时很容易只改一处 —— 表现就是「地址栏直接敲能进，但菜单里找不到」。
 */
const menus = computed(() =>
  router
    .getRoutes()
    .filter((r) => r.meta.title && r.name)
    .filter((r) => !r.meta.permission || auth.can(r.meta.permission))
    .sort((a, b) => (a.meta.order ?? 99) - (b.meta.order ?? 99))
    .map((r) => ({
      name: String(r.name),
      path: r.path,
      title: r.meta.title as string,
      icon: iconOf(r.meta.icon),
    })),
)

/**
 * 没设头像时 el-avatar 里显示什么。
 *
 * ⚠️ 一定要给回退值：el-avatar 的默认插槽就是「图没设置 / 加载失败」时显示的内容，
 *    留空就是一个空心的灰圈。取昵称（没昵称用用户名）的首字。
 */
const avatarText = computed(() =>
  (auth.user?.nickname || auth.user?.username || '?').trim().charAt(0).toUpperCase(),
)

/**
 * 右上角用户下拉的命令分发。
 *
 * ⚠️ 别把 `@command` 直接绑到 `onLogout` 上 —— 那样会**忽略传进来的命令**，
 *    将来往菜单里加一项（比如「修改密码」），点它也会把人踢下线。
 *    这里显式分发：加菜单项时记得也加一个分支。
 */
async function onCommand(command: string): Promise<void> {
  if (command === 'password') {
    pwdVisible.value = true
    return
  }
  if (command === 'sessions') {
    sessionVisible.value = true
    return
  }
  if (command === 'logout') {
    await auth.logout()
    await router.replace({ name: 'login' })
  }
}

/** 菜单点击：当前路径短路防御，捕获重复导航与被新导航取消的异常 */
function onMenuSelect(path: string): void {
  if (route.path === path) return
  void router.push(path).catch((err) => {
    if (
      isNavigationFailure(err, NavigationFailureType.duplicated | NavigationFailureType.cancelled)
    ) {
      return
    }
    console.error('[AdminLayout] 菜单导航异常:', err)
  })
}

/** 告警按钮点击：当前已在告警页时短路返回 */
function onAlertClick(): void {
  if (route.name === 'alerts') return
  void router.push({ name: 'alerts' }).catch((err) => {
    if (
      isNavigationFailure(err, NavigationFailureType.duplicated | NavigationFailureType.cancelled)
    ) {
      return
    }
    console.error('[AdminLayout] 告警导航异常:', err)
  })
}

// ---------- 高危告警未读数与定时轮询 ----------
const unreadAlerts = ref(0)

/** 修改密码弹窗 —— 从右上角头像菜单打开 */
const pwdVisible = ref(false)
/** 会话管理弹窗 —— 从右上角头像菜单打开 */
const sessionVisible = ref(false)
let alertTimer: ReturnType<typeof setInterval> | null = null

async function fetchUnreadAlerts(): Promise<void> {
  if (!auth.can('admin:alert:list')) return
  try {
    unreadAlerts.value = await alertApi.unreadCount()
  } catch {
    // 接口异常时静默忽略，不打断主界面
  }
}

onMounted(() => {
  void fetchUnreadAlerts()
  // 60 秒轮询一次高危操作未读数
  alertTimer = setInterval(() => {
    void fetchUnreadAlerts()
  }, 60_000)
})

onUnmounted(() => {
  if (alertTimer) {
    clearInterval(alertTimer)
    alertTimer = null
  }
})

// 路由变化时（例如在告警页已读完或切回首页），及时更新角标
watch(
  () => route.path,
  () => {
    void fetchUnreadAlerts()
  },
)
</script>

<template>
  <el-container class="layout">
    <el-aside width="220px" class="layout__aside mf-glass--edge">
      <div class="layout__brand">MindForge 管理后台</div>

      <el-menu :default-active="route.path" class="layout__menu" @select="onMenuSelect">
        <el-menu-item v-for="m in menus" :key="m.name" :index="m.path">
          <el-icon v-if="m.icon"><component :is="m.icon" /></el-icon>
          <span>{{ m.title }}</span>
        </el-menu-item>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header class="layout__header mf-glass--edge">
        <span class="layout__title">{{ route.meta.title ?? '' }}</span>

        <div class="layout__actions">
          <!-- 高危告警铃铛按钮 -->
          <button
            v-if="auth.can('admin:alert:list')"
            type="button"
            class="layout__alert-btn"
            :title="unreadAlerts > 0 ? `有 ${unreadAlerts} 条未读高危告警` : '告警中心'"
            :aria-label="unreadAlerts > 0 ? `有 ${unreadAlerts} 条未读高危告警` : '告警中心'"
            @click="onAlertClick"
          >
            <el-badge :value="unreadAlerts" :max="99" :hidden="unreadAlerts === 0">
              <el-icon><Bell /></el-icon>
            </el-badge>
          </button>

          <!-- 主题切换。图标显示的是「点了会切到哪个」，不是当前状态 ——
               moon 表示「切到深色」，这是这类按钮的通行约定。

               ★ 这里刻意用原生 title 而不是 <el-tooltip>：
                 一是省一个组件 chunk（图标按钮的提示用原生 title 足够），
                 二是加新 EP 组件会触发 Vite 重新优化依赖，
                 在助手沙箱里会撞上安全删除拦截、把 dev server 搞崩。 -->
          <button
            type="button"
            class="layout__theme"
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
                接口公开、每次 302 跳现签的 OSS URL，<img> 能直接加载，不用带 token。
                ⚠️ 用 `|| undefined` 而不是空串：el-avatar 只看 src 真假，
                   给空串它会去请求当前页地址，然后渲染成「图裂了」的图标。
              -->
              <el-avatar class="layout__avatar" :size="26" :src="auth.user?.avatarUrl || undefined">
                {{ avatarText }}
              </el-avatar>
              <span class="layout__user-text">
                {{ auth.user?.nickname || auth.user?.username || '未登录' }}
              </span>
              <el-icon><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="password">修改密码</el-dropdown-item>
                <el-dropdown-item command="sessions">登录设备与安全</el-dropdown-item>
                <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <el-main class="layout__main">
        <router-view />
      </el-main>
    </el-container>

    <!-- 放在 el-container 外面：弹窗自带 append-to-body，这里只为语义清楚 -->
    <ChangePasswordDialog v-model="pwdVisible" />
    <AdminSessionDialog v-model="sessionVisible" />
  </el-container>
</template>

<style scoped>
.layout {
  height: 100%;
}

/* ★ Liquid Glass：侧边栏是【玻璃层】—— 浮在内容之上，让背后的渐变透出来。
   玻璃配方（着色 / 模糊 / 降级）全部交给共享的 .mf-glass--edge，
   这里只留布局相关的东西。
   ⚠️ 别在这儿手写 backdrop-filter —— 实测踩过：手写的那份会漏掉
      prefers-reduced-transparency 降级，无障碍就破了。 */
.layout__aside {
  border-right: 1px solid var(--mf-glass-border-soft);
}

.layout__brand {
  display: flex;
  align-items: center;
  height: 60px;
  padding: 0 var(--mf-space-6);
  font-weight: var(--mf-weight-medium);
  border-bottom: 1px solid var(--mf-glass-border-soft);
}

.layout__menu {
  border-right: none;
}

/* 顶栏同样是玻璃层，配方同样走 .mf-glass--edge */
.layout__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--mf-glass-border-soft);
}

.layout__title {
  font-size: var(--mf-font-lg);
  font-weight: var(--mf-weight-medium);
  letter-spacing: -0.02em;
}

.layout__actions {
  display: flex;
  align-items: center;
  gap: var(--mf-space-2);
}

/* 主题切换按钮：圆形玻璃按钮。
   ★ 它是「功能层」元素，所以用玻璃 + 轻微回弹，和用户区保持同一套语言。
   ⚠️ 尺寸写死 32px 是为了「点击热区 ≥ 32px」这个无障碍底线，
      不是因为好看 —— 别为了紧凑把它压小。 */
.layout__theme,
.layout__alert-btn {
  position: relative;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 1px solid var(--mf-glass-border-soft);
  border-radius: var(--mf-radius-pill);
  background-color: var(--mf-glass-tint);
  color: var(--mf-text-secondary);
  font-size: var(--mf-font-md);
  cursor: pointer;
  transition:
    background-color var(--mf-duration-fast) var(--mf-ease-out),
    color var(--mf-duration-fast) var(--mf-ease-out),
    transform var(--mf-duration-fast) var(--mf-ease-spring);
}

.layout__theme:hover,
.layout__alert-btn:hover {
  background-color: var(--mf-glass-tint-strong);
  color: var(--mf-text-primary);
}

.layout__theme:active,
.layout__alert-btn:active {
  transform: scale(0.92);
}

/* 键盘可达性：默认的 focus ring 在玻璃上很糊，换成主色描边 */
.layout__theme:focus-visible,
.layout__alert-btn:focus-visible {
  outline: 2px solid var(--mf-primary);
  outline-offset: 2px;
}

.layout__alert-btn :deep(.el-badge) {
  display: flex;
  align-items: center;
  justify-content: center;
}

.layout__alert-btn :deep(.el-badge__content) {
  top: -2px;
  right: -2px;
  transform: scale(0.75);
}

/* 用户区做成胶囊按钮 —— 悬停有反馈，符合「功能层元素可交互」的暗示 */
.layout__user {
  display: flex;
  gap: var(--mf-space-2);
  align-items: center;
  padding: var(--mf-space-1) var(--mf-space-3) var(--mf-space-1) var(--mf-space-1);
  border-radius: var(--mf-radius-pill);
  color: var(--mf-text-secondary);
  cursor: pointer;
  transition:
    background-color var(--mf-duration-fast) var(--mf-ease-out),
    color var(--mf-duration-fast) var(--mf-ease-out);
}

/*
  头像。默认插槽（首字）用品牌蓝渐变 —— 没上传头像时顶栏不会出现一块突兀的灰。
*/
.layout__avatar {
  flex: none;
  font-size: 13px;
  color: #fff;
  background: linear-gradient(160deg, #4a9eff, #0071e3);
}

/* 名字太长时截断 —— flex 子项不给 min-width: 0 的话省略号不生效 */
.layout__user-text {
  min-width: 0;
  max-width: 8em;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.layout__user:hover {
  background-color: var(--mf-glass-tint-strong);
  color: var(--mf-text-primary);
}

/* 主区域保持透明 —— 卡片自己就是玻璃，浮在页面渐变上。
   ⚠️ 这里【不能】再刷一层实色底，否则整页玻璃全被盖住。 */
.layout__main {
  padding: var(--mf-space-6);
  background-color: transparent;
}
</style>
