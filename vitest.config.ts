import { fileURLToPath, URL } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

/**
 * 前端单测配置（Vitest + jsdom）。
 *
 * 刻意和两个 app 的 vite.config.ts 分开：
 *   - 生产构建不加载测试文件、不引入 jsdom / @vue/test-utils；
 *   - 测试不和 dev server / preview 的代理配置纠缠（用例里不真发请求）。
 * 两个端是两个 project（别名 `@` 各指各的 src），shared 的用例放在 user project 下跑。
 *
 * ⚠️ 生产环境由 unplugin-auto-import 注入的 ElMessage / ElMessageBox 在测试里
 *    不经过自动导入插件，统一在 apps/user/src/test/setup.ts 挂到 globalThis。
 */
const sharedAlias = [
  {
    find: /^@mindforge\/shared$/,
    replacement: fileURLToPath(new URL('./packages/shared/src/index.ts', import.meta.url)),
  },
  {
    find: /^@mindforge\/shared\/styles$/,
    replacement: fileURLToPath(new URL('./packages/shared/styles/index.css', import.meta.url)),
  },
]

export default defineConfig({
  test: {
    projects: [
      {
        plugins: [vue()],
        resolve: {
          alias: [
            ...sharedAlias,
            { find: '@', replacement: fileURLToPath(new URL('./apps/user/src', import.meta.url)) },
          ],
        },
        test: {
          name: 'user',
          environment: 'jsdom',
          clearMocks: true,
          restoreMocks: true,
          include: ['packages/shared/src/**/*.spec.ts', 'apps/user/src/**/*.spec.ts'],
          setupFiles: ['./apps/user/src/test/setup.ts'],
        },
      },
      {
        resolve: {
          alias: [
            ...sharedAlias,
            { find: '@', replacement: fileURLToPath(new URL('./apps/admin/src', import.meta.url)) },
          ],
        },
        test: {
          name: 'admin',
          environment: 'jsdom',
          clearMocks: true,
          restoreMocks: true,
          include: ['apps/admin/src/**/*.spec.ts'],
          setupFiles: ['./apps/admin/src/test/setup.ts'],
        },
      },
    ],

    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'text', 'html'],
      reportsDirectory: './coverage',
      // 只统计这一批有对应用例的核心模块，避免把整个 app 的低覆盖数字摊进来误读；
      // 后续每补一个模块的用例，就在这里加一行。
      include: [
        'packages/shared/src/http.ts',
        'packages/shared/src/auth.ts',
        'packages/shared/src/permission.ts',
        'packages/shared/src/format.ts',
        'packages/shared/src/router-util.ts',
        'apps/user/src/utils/markdown.ts',
        'apps/user/src/stores/auth.ts',
        'apps/user/src/api/index.ts',
        'apps/user/src/features/chat/api/chat.api.ts',
        'apps/user/src/features/chat/components/ChatComposer.vue',
        'apps/user/src/views/ChatView.vue',
        'apps/user/src/features/chat/composables/useStreamChat.ts',
        'apps/user/src/features/chat/composables/useChatSession.ts',
        'apps/user/src/features/job/composables/useJobKanban.ts',
        'apps/user/src/features/job/composables/useCalendarGridMatrix.ts',
        'apps/user/src/features/job/composables/useInvitationExtract.ts',
        'apps/user/src/features/job/composables/useJobDetail.ts',
        'apps/user/src/features/offer/composables/useOffersPage.ts',
        'apps/user/src/features/knowledge/composables/useKnowledgeDetail.ts',
        'apps/user/src/features/salary/salaryMeta.ts',
        'apps/user/src/features/salary/composables/useSalaryEstimate.ts',
        'apps/user/src/features/interview/composables/useInterviewSession.ts',
        'apps/user/src/features/interview/composables/useMistakePractice.ts',
        'apps/user/src/features/resume/composables/useResumeExport.ts',
        'apps/user/src/features/resume/composables/useJobMatchScore.ts',
        'apps/user/src/features/landing/useLandingActions.ts',
        'apps/user/src/features/landing/useCareWeather.ts',
        'apps/user/src/features/landing/careLine.ts',
        'apps/user/src/features/landing/careMetrics.ts',
        'apps/user/src/features/landing/LandingCareCard.vue',
        'apps/user/src/features/landing/CareWarmLine.vue',
        'apps/user/src/features/landing/CareMetricList.vue',
        'apps/user/src/features/landing/CareMetricIcon.vue',
        'apps/user/src/features/landing/CareWeatherGlyph.vue',
        'apps/user/src/stores/aiTask.ts',
        'apps/user/src/stores/theme.ts',
        'apps/user/src/composables/useAiTask.ts',
        'apps/user/src/composables/useAutoRefresh.ts',
        'apps/user/src/composables/useSecondaryConfirm.ts',
        'apps/user/src/composables/useBatchSelection.ts',
        'apps/user/src/components/list/ListPage.vue',
        'apps/user/src/components/list/ListSection.vue',
        'apps/user/src/components/list/ListBatchBar.vue',
        'apps/user/src/composables/useBatchSelection.ts',
        'apps/user/src/components/list/ListPage.vue',
        'apps/user/src/components/list/ListSection.vue',
        'apps/user/src/components/list/ListBatchBar.vue',
        'apps/user/src/composables/useSlowTask.ts',
        'apps/user/src/composables/useNow.ts',
        'apps/user/src/composables/useCodeCountdown.ts',
        'packages/shared/src/theme.ts',
        'apps/admin/src/stores/auth.ts',
        'apps/admin/src/stores/theme.ts',
        'apps/admin/src/composables/useSecondaryConfirm.ts',
        'apps/admin/src/composables/useAutoRefresh.ts',
      ],
      // 口径：上面这批「已有对应用例的核心模块」的全局门槛，防止新增代码把覆盖率往下拉；
      // 当前实测（28 个模块，含 ChatView / ChatComposer）行/语句 97.1%、分支 89.0%、函数 90.4%，先卡在略低一档。
      thresholds: {
        lines: 95,
        statements: 95,
        functions: 90,
        branches: 86,
      },
    },
  },
})
