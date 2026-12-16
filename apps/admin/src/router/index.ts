import { doneProgress, lazyView, startProgress, type Permission } from '@mindforge/shared'
import { createRouter, createWebHistory } from 'vue-router'

import { setSessionExpiredHandler, tokenStore } from '@/api'
import { useAuthStore } from '@/stores/auth'
import { ElMessage } from 'element-plus'

// 给路由的 meta 补上我们自己的字段
declare module 'vue-router' {
  interface RouteMeta {
    /** 访问这个页面需要的权限码。不写 = 登录即可 */
    permission?: Permission
    /** 侧边栏里的名字。不写 = 不进菜单（登录页 / 404 这类） */
    title?: string
    /** 侧边栏图标（@element-plus/icons-vue 的组件名） */
    icon?: string
    /** 菜单排序，小的在前 */
    order?: number
  }
}

const router = createRouter({
  /**
   * ⚠️ 用 `import.meta.env.BASE_URL` 而不是硬编码 '/admin/' ——
   * 它等于 vite.config.ts 里的 `base`，改一处两边都对。
   * 硬编码的话，换个部署路径（比如放到 /console/）就会全部 404。
   */
  history: createWebHistory(import.meta.env.BASE_URL),

  routes: [
    {
      path: '/login',
      name: 'login',
      component: lazyView(() => import('@/views/LoginView.vue')),
    },
    {
      path: '/forbidden',
      name: 'forbidden',
      component: lazyView(() => import('@/views/ForbiddenView.vue')),
    },
    {
      path: '/',
      component: lazyView(() => import('@/layouts/AdminLayout.vue')),
      redirect: { name: 'dashboard' },
      children: [
        {
          path: 'dashboard',
          name: 'dashboard',
          component: lazyView(() => import('@/views/DashboardView.vue')),
          meta: { title: '首页', icon: 'Odometer', order: 1, permission: 'admin:dashboard:read' },
        },
        {
          path: 'users',
          name: 'users',
          component: lazyView(() => import('@/views/UserListView.vue')),
          meta: { title: '用户管理', icon: 'User', order: 2, permission: 'admin:user:list' },
        },
        {
          path: 'roles',
          name: 'roles',
          component: lazyView(() => import('@/views/RoleListView.vue')),
          meta: { title: '角色权限', icon: 'Key', order: 3, permission: 'admin:role:list' },
        },
        {
          path: 'knowledge-bases',
          name: 'knowledge-bases',
          component: lazyView(() => import('@/views/KnowledgeListView.vue')),
          meta: {
            title: '知识库',
            icon: 'Collection',
            order: 4,
            permission: 'admin:knowledge:list',
          },
        },
        {
          path: 'documents',
          name: 'documents',
          component: lazyView(() => import('@/views/DocumentListView.vue')),
          meta: { title: '文档', icon: 'Document', order: 5, permission: 'admin:document:list' },
        },
        {
          path: 'ai-models',
          name: 'ai-models',
          component: lazyView(() => import('@/views/AiModelListView.vue')),
          meta: { title: 'AI 配置', icon: 'Cpu', order: 6, permission: 'admin:ai:manage' },
        },
        {
          path: 'ai-guard',
          name: 'ai-guard',
          component: lazyView(() => import('@/views/AiGuardView.vue')),
          meta: { title: 'AI 成本防护', icon: 'Warning', order: 6.6, permission: 'admin:ai:manage' },
        },
        {
          path: 'agent',
          name: 'agent',
          component: lazyView(() => import('@/views/AgentView.vue')),
          meta: {
            title: 'Agent 工具箱',
            icon: 'Connection',
            order: 6.5,
            permission: 'admin:agent:manage',
          },
        },
        {
          path: 'audit-logs',
          name: 'audit-logs',
          component: lazyView(() => import('@/views/AuditLogListView.vue')),
          meta: { title: '审计日志', icon: 'Tickets', order: 7, permission: 'admin:audit:list' },
        },
        {
          path: 'prompts',
          name: 'prompts',
          component: lazyView(() => import('@/views/PromptListView.vue')),
          meta: {
            title: 'Prompt 管理',
            icon: 'EditPen',
            order: 8,
            permission: 'admin:prompt:manage',
          },
        },
        {
          path: 'usage',
          name: 'usage',
          component: lazyView(() => import('@/views/UsageView.vue')),
          meta: { title: 'AI 用量', icon: 'TrendCharts', order: 9, permission: 'admin:usage:read' },
        },
        {
          path: 'perf-metrics',
          name: 'perf-metrics',
          component: lazyView(() => import('@/views/PerfMetricsView.vue')),
          meta: {
            title: '性能监控',
            icon: 'Timer',
            order: 9.2,
            permission: 'admin:usage:read',
          },
        },
        {
          path: 'alerts',
          name: 'alerts',
          component: lazyView(() => import('@/views/AlertListView.vue')),
          meta: { title: '高危告警', icon: 'Bell', order: 10, permission: 'admin:alert:list' },
        },
        {
          // 开发用的设计规范页 —— 不设 permission（登录即可看）
          path: 'style-guide',
          name: 'style-guide',
          component: lazyView(() => import('@/views/StyleGuideView.vue')),
          meta: { title: '设计规范', icon: 'Brush', order: 90 },
        },
      ],
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: lazyView(() => import('@/views/NotFoundView.vue')),
    },
  ],
})

// 会话彻底失效（刷新也失败）→ 清状态 + 跳登录
setSessionExpiredHandler(() => {
  useAuthStore().reset()
  void router.replace({ name: 'login' })
})

let pendingFetchMe: Promise<void> | null = null

router.beforeEach(async (to, from) => {
  if (to.path !== from.path) {
    startProgress()
  }

  const auth = useAuthStore()
  const hasToken = tokenStore.getAccess() !== null

  // 登录页：已登录的话别让用户再看它
  if (to.name === 'login') {
    return hasToken ? { name: 'dashboard' } : true
  }

  if (!hasToken) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  // 刷新页面后 Pinia 是空的 —— 补拉一次当前用户（单飞保护，防并发竞态）。
  if (!auth.loaded) {
    pendingFetchMe ??= auth.fetchMe().finally(() => {
      pendingFetchMe = null
    })
    try {
      await pendingFetchMe
    } catch {
      auth.reset()
      return { name: 'login', query: { redirect: to.fullPath } }
    }
  }

  // 权限守卫。
  // ⚠️ 这只是 UX —— 后端每个接口都有 @PreAuthorize，那才是真防线。
  //    前端拦住了只是不让用户看到进不去的页面，拦不住有心人直接发请求。
  const required = to.meta.permission
  if (required && !auth.can(required)) {
    ElMessage.warning({
      message: `您暂无权限访问「${to.meta.title || '该页面'}」，请联系管理员分配对应权限`,
      grouping: true,
    })
    return { name: 'forbidden' }
  }

  return true
})

router.afterEach(() => {
  doneProgress()
})

router.onError((error) => {
  doneProgress()
  // 动态导入分包在 dev 阶段被 Vite 依赖优化中断时自动重试刷新
  if (
    error?.message &&
    /fetch dynamically imported module|Importing a module script failed/i.test(error.message)
  ) {
    window.location.reload()
  }
})

export default router
