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
    /** 无需登录即可访问 */
    public?: boolean
    /** 侧边栏里的名字。不写 = 不进菜单（登录 / 注册 / 404 这类） */
    title?: string
    /** 侧边栏图标（@element-plus/icons-vue 的组件名） */
    icon?: string
    /** 菜单排序，小的在前 */
    order?: number
    /** 菜单里标成「未开放」并置灰 —— 页面还没做，先占位让人知道有这功能 */
    comingSoon?: boolean
  }
}

const router = createRouter({
  /**
   * ⚠️ 用 `import.meta.env.BASE_URL` 而不是硬编码 '/' ——
   * 它等于 vite.config.ts 里的 `base`，改一处两边都对。
   * 用户端的 base 是 '/'（管理端是 '/admin/'）。
   */
  history: createWebHistory(import.meta.env.BASE_URL),

  routes: [
    {
      path: '/login',
      name: 'login',
      component: lazyView(() => import('@/views/LoginView.vue')),
    },
    {
      path: '/register',
      name: 'register',
      component: lazyView(() => import('@/views/RegisterView.vue')),
    },
    {
      // 找回密码：未登录可用（靠邮箱验证码认人）
      path: '/forgot-password',
      name: 'forgot-password',
      component: lazyView(() => import('@/views/ForgotPasswordView.vue')),
    },
    {
      path: '/forbidden',
      name: 'forbidden',
      component: lazyView(() => import('@/views/ForbiddenView.vue')),
    },
    {
      // 根路由承载两种形态：子路由 path 为空时是公开官网，其余是登录后的应用外壳。
      // UserLayout 会按路由名判断是否渲染顶栏。
      path: '/',
      component: lazyView(() => import('@/layouts/UserLayout.vue')),
      children: [
        {
          path: '',
          name: 'landing',
          component: lazyView(() => import('@/views/LandingView.vue')),
          meta: { public: true },
        },
        {
          path: 'workspace',
          name: 'workspace',
          component: lazyView(() => import('@/views/WorkspaceView.vue')),
          meta: { title: '工作台', icon: 'HomeFilled', order: 1 },
        },
        {
          path: 'resumes',
          name: 'resumes',
          component: lazyView(() => import('@/views/ResumeListView.vue')),
          meta: { title: '我的简历', icon: 'Document', order: 2, permission: 'app:resume:read' },
        },
        {
          // 详情不进菜单（没有 title），只能从列表点进来
          path: 'resumes/:id',
          name: 'resume-detail',
          component: lazyView(() => import('@/views/ResumeDetailView.vue')),
          meta: { permission: 'app:resume:read' },
        },
        {
          path: 'jobs',
          name: 'jobs',
          component: lazyView(() => import('@/views/JobListView.vue')),
          meta: { title: '目标职位', icon: 'Briefcase', order: 3, permission: 'app:job:read' },
        },
        {
          // 详情不进菜单（没有 title），只能从列表点进来
          path: 'jobs/:id',
          name: 'job-detail',
          component: lazyView(() => import('@/views/JobDetailView.vue')),
          meta: { permission: 'app:job:read' },
        },
        {
          path: 'interviews',
          name: 'interviews',
          component: lazyView(() => import('@/views/InterviewListView.vue')),
          meta: {
            title: '模拟面试',
            icon: 'Microphone',
            order: 4,
            permission: 'app:interview:read',
          },
        },
        {
          // 面试间（五步流程 + 报告）。不进菜单。
          path: 'interviews/:id',
          name: 'interview-room',
          component: lazyView(() => import('@/views/InterviewRoomView.vue')),
          meta: { permission: 'app:interview:read' },
        },
        {
          path: 'knowledge',
          name: 'knowledge',
          component: lazyView(() => import('@/views/KnowledgeListView.vue')),
          meta: { title: '知识库', icon: 'Collection', order: 5, permission: 'app:knowledge:read' },
        },
        {
          // 库详情（文档列表 + 上传）。不进菜单。
          path: 'knowledge/:id',
          name: 'knowledge-detail',
          component: lazyView(() => import('@/views/KnowledgeDetailView.vue')),
          meta: { permission: 'app:knowledge:read' },
        },
        {
          // 语义检索（只查不生成）。order 5.5 让它紧挨着「知识库」——
          // 它搜的就是知识库里的内容，放一起用户才找得到
          path: 'search',
          name: 'knowledge-search',
          component: lazyView(() => import('@/views/KnowledgeSearchView.vue')),
          meta: { title: '知识搜索', icon: 'Search', order: 5.5, permission: 'app:rag:search' },
        },
        {
          path: 'chat',
          name: 'chat',
          component: lazyView(() => import('@/views/ChatView.vue')),
          meta: { title: 'AI 问答', icon: 'ChatDotRound', order: 6, permission: 'app:rag:search' },
        },
        {
          // 五维打分对比。order 4.5 让它排在「模拟面试」和「知识库」之间
          path: 'offers',
          name: 'offers',
          component: lazyView(() => import('@/views/OffersView.vue')),
          meta: { title: 'Offer 对比', icon: 'Trophy', order: 4.5, permission: 'app:offer:read' },
        },
        {
          // 薪酬测算（AI 参考区间）。紧挨 Offer 对比 —— 两者都是「谈钱」的场景
          path: 'salary',
          name: 'salary',
          component: lazyView(() => import('@/views/SalaryView.vue')),
          meta: {
            title: '薪酬测算',
            icon: 'TrendCharts',
            order: 4.7,
            permission: 'app:salary:read',
          },
        },
        {
          // 最近删除：删除后的恢复入口。放最后 —— 低频，但真需要时救命
          path: 'recycle-bin',
          name: 'recycle-bin',
          component: lazyView(() => import('@/views/RecycleBinView.vue')),
          meta: { title: '最近删除', icon: 'Delete', order: 91, permission: 'app:recycle:read' },
        },
        {
          path: 'profile',
          name: 'profile',
          component: lazyView(() => import('@/views/ProfileView.vue')),
          meta: { title: '个人资料', icon: 'User', order: 90 },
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

  // 官网首页：登录前后都能看。未登录访问受保护页面时仍会跳登录。
  if (to.meta.public) {
    // 带着 token 刷新官网时，补拉一次用户信息，让 CTA 能正确显示「进入工作台」。
    // 失败不拦官网 —— 官网本身不需要登录态。
    if (hasToken && !auth.loaded) {
      try {
        // 静默探测：过期 token 刷新失败时不能触发全局跳登录（否则官网会被踢到 /login）
        await auth.fetchMe(true)
      } catch {
        // token 已失效：清掉本地登录态，官网仍可正常浏览，
        // 之后点「登录」也不会被误判成已登录而跳去工作台。
        auth.reset()
      }
    }
    return true
  }

  // 登录 / 注册 / 找回密码：这三个都是「还没登录」才能用的页面。
  // 已登录的话别让用户再看它们（尤其是找回密码，会让人以为账号出问题了）。
  if (to.name === 'login' || to.name === 'register' || to.name === 'forgot-password') {
    return hasToken ? { name: 'workspace' } : true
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
