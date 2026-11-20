import { fileURLToPath, URL } from 'node:url'

import vue from '@vitejs/plugin-vue'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'
import { defineConfig } from 'vite'

export default defineConfig({
  /**
   * ⚠️ 用户端 base 是 `/`（管理端是 `/admin/`）。
   *
   * 两个端的部署形态不同：
   *   用户端 —— 站点根目录，访问 http://xxx/
   *   管理端 —— 挂在子路径，访问 http://xxx/admin/
   * 上线时 nginx 先匹配 /admin/ 分流给管理端，剩下的都归用户端。
   *
   * ⚠️ 两个端**同源部署**，所以 localStorage 是共享的 ——
   * token 的 key 前缀必须区分开（见 src/api/index.ts），否则互相覆盖登录态。
   */
  base: '/',

  plugins: [
    vue(),

    // Element Plus 按需引入，理由同管理端：不按需的话整个库会打进产物（1MB+）。
    // 详见 apps/admin/vite.config.ts 里的说明。
    AutoImport({
      resolvers: [ElementPlusResolver()],
      dts: 'auto-imports.d.ts',
    }),
    Components({
      dirs: ['src/components', 'src/features'],
      resolvers: [ElementPlusResolver()],
      dts: 'components.d.ts',
    }),
  ],

  optimizeDeps: {
    exclude: ['@mindforge/shared'],
    include: [
      'vue',
      'vue-router',
      'pinia',
      'echarts',
      'element-plus',
      '@element-plus/icons-vue',
      'element-plus/es',
      'element-plus/es/components/alert/style/css',
      'element-plus/es/components/badge/style/css',
      'element-plus/es/components/button/style/css',
      'element-plus/es/components/card/style/css',
      'element-plus/es/components/checkbox/style/css',
      'element-plus/es/components/config-provider/style/css',
      'element-plus/es/components/date-picker/style/css',
      'element-plus/es/components/dialog/style/css',
      'element-plus/es/components/divider/style/css',
      'element-plus/es/components/drawer/style/css',
      'element-plus/es/components/dropdown/style/css',
      'element-plus/es/components/dropdown-menu/style/css',
      'element-plus/es/components/dropdown-item/style/css',
      'element-plus/es/components/empty/style/css',
      'element-plus/es/components/form/style/css',
      'element-plus/es/components/form-item/style/css',
      'element-plus/es/components/icon/style/css',
      'element-plus/es/components/input/style/css',
      'element-plus/es/components/input-number/style/css',
      'element-plus/es/components/loading/style/css',
      'element-plus/es/components/message/style/css',
      'element-plus/es/components/message-box/style/css',
      'element-plus/es/components/notification/style/css',
      'element-plus/es/components/option/style/css',
      'element-plus/es/components/pagination/style/css',
      'element-plus/es/components/progress/style/css',
      'element-plus/es/components/radio/style/css',
      'element-plus/es/components/radio-button/style/css',
      'element-plus/es/components/radio-group/style/css',
      'element-plus/es/components/result/style/css',
      'element-plus/es/components/select/style/css',
      'element-plus/es/components/table/style/css',
      'element-plus/es/components/table-column/style/css',
      'element-plus/es/components/tag/style/css',
      'element-plus/es/components/tooltip/style/css',
      'element-plus/es/components/upload/style/css',
    ],
  },

  resolve: {
    // ⚠️ 正则精确匹配，不能用字符串前缀 —— 否则会把 `@mindforge/shared/styles`
    //    也吃掉，拼成 `.../src/index.ts/styles` 这种不存在的路径。
    alias: [
      {
        find: /^@mindforge\/shared$/,
        replacement: fileURLToPath(new URL('../../packages/shared/src/index.ts', import.meta.url)),
      },
      {
        find: /^@mindforge\/shared\/styles$/,
        replacement: fileURLToPath(
          new URL('../../packages/shared/styles/index.css', import.meta.url),
        ),
      },
      {
        find: '@',
        replacement: fileURLToPath(new URL('./src', import.meta.url)),
      },
    ],
  },

  server: {
    /**
     * 端口和管理端错开（管理端 5174）。
     * 5173 是 Vite 的默认端口，用户端占它。
     */
    port: 5173,
    // 后端 context-path 就是 /api，不用 rewrite
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },

  /**
   * preview 也挂同一份代理。
   *
   * `vite preview` 只服务构建产物、没有后端，页面里的 `/api/**` 会直接 404 ——
   * 想拿「构建产物」做联调（比如助手环境跑不了 dev server 时）就必须在这里再配一次。
   */
  preview: {
    port: 5176,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
})
