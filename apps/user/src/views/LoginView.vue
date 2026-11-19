<script setup lang="ts">
import { Lock, Message, User } from '@element-plus/icons-vue'
import type { FormInstance, FormRules } from 'element-plus'
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { BizError } from '@mindforge/shared'

import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const formRef = ref<FormInstance>()
const loading = ref(false)

/**
 * 登录标识类型。
 *
 * 后端只收一个 `username` 字段，会自己判断「是用户名还是邮箱」——
 * 这里的切换管两件事：输入框的文案 / 校验规则，以及同样的字符串别被误读成另一种标识。
 * （比如用户选了邮箱却打成了用户名，前端先拦下来，不用等后端报「密码错误」）
 */
type LoginMode = 'username' | 'email'
const mode = ref<LoginMode>('username')

const form = reactive({ username: '', password: '' })

// 从注册页跳过来时会带上 ?username=xxx —— 帮他填好，省得再打一遍。
// ⚠️ 只取字符串：query 的值可能是数组（?username=a&username=b），
//    直接赋给 v-model 会让 el-input 拿到数组，输入框显示成空白。
const fromRegister = route.query.username
if (typeof fromRegister === 'string') form.username = fromRegister

const rules = computed<FormRules<typeof form>>(() => ({
  username:
    mode.value === 'email'
      ? [
          { required: true, message: '请输入邮箱', trigger: 'blur' },
          {
            pattern: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,64}$/,
            message: '请输入正确的邮箱格式（如 user@example.com）',
            trigger: 'blur',
          },
        ]
      : [
          { required: true, message: '请输入用户名', trigger: 'blur' },
          { min: 2, max: 32, message: '用户名需为 2~32 位', trigger: 'blur' },
        ],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
}))

/**
 * 切换登录方式：两个输入框都清空，并把整张表单的校验态重置。
 * 标识为什么要清：刚才打的用户名几乎一定不是合法邮箱。
 * 密码为什么要一起清：切模式等于换个身份重新登，留着上一个身份的密码没有意义。
 */
function onModeChange(): void {
  // 切换登录方式视为一次「重新开始」：输入清空 + 校验态整体归零。
  //
  // ⚠️ clearValidate() 必须【不带参数】。只清 'username' 的后果（第一版踩过）：
  //    密码框先失焦报了「请输入密码」，之后切到邮箱、再切回用户名，
  //    那条红框和提示一路挂着不放 —— 看起来像「新模式已经校验过一遍」，
  //    其实用户什么都没输。
  form.username = ''
  form.password = ''
  formRef.value?.clearValidate()
}

async function onSubmit(): Promise<void> {
  if (loading.value) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  try {
    await auth.login({ username: form.username.trim(), password: form.password })

    // 登录成功但没有一个 app:* 权限（典型：只挂了 ADMIN、没挂 USER）——
    // 继续跳转会进到一片 403 的页面，看着像系统坏了。这里直接说清楚并留在登录页。
    if (!auth.hasUserSideAccess) {
      await ElMessageBox.alert(
        '你的账号只有管理端角色，用户端的简历、职位、知识库等功能都无法访问。' +
          '如需使用，请联系管理员在「用户管理 → 分配角色」里同时勾选 USER。',
        '该账号未开通用户端权限',
        { type: 'warning', confirmButtonText: '知道了' },
      ).catch(() => {})
      // 清掉本地登录态：token 留着也没用，只会让路由守卫以为已登录
      auth.reset()
      return
    }

    // 被守卫拦下来的话 query 里带着原目标，登录后送回去
    const redirect = route.query.redirect
    await router.replace(typeof redirect === 'string' ? redirect : { name: 'workspace' })
  } catch (e) {
    // BizError 里装的是后端原话（「用户名或密码错误」），直接给用户看
    ElMessage.error(e instanceof BizError ? e.message : '登录失败，请稍后重试')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="auth">
    <el-card class="auth__card">
      <div class="auth__brand">
        <span class="auth__logo">M</span>
      </div>
      <h1 class="auth__title">欢迎回来</h1>
      <p class="auth__subtitle">登录 MindForge AI，继续你的求职准备</p>

      <el-radio-group
        v-model="mode"
        class="auth__mode"
        size="small"
        @change="onModeChange"
      >
        <el-radio-button value="username">用户名登录</el-radio-button>
        <el-radio-button value="email">邮箱登录</el-radio-button>
      </el-radio-group>

      <!--
        ⚠️ validate-on-rule-change 必须关掉（EP 默认是 true）。
        下面的 rules 是 computed，切换「用户名 / 邮箱」会返回一个全新的对象，
        el-form 内部 watch(rules) 一旦看到规则变了就立刻 validate() 整张表单 ——
        于是刚点完切换，还没碰任何输入框，标识框和密码框就一起标红了。
        关掉之后校验只由各规则的 trigger: 'blur' 和提交时的 validate() 驱动。
      -->
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        :validate-on-rule-change="false"
        label-position="top"
        @submit.prevent="onSubmit"
      >
        <el-form-item :label="mode === 'email' ? '邮箱' : '用户名'" prop="username">
          <el-input
            v-model="form.username"
            :prefix-icon="mode === 'email' ? Message : User"
            :placeholder="mode === 'email' ? '注册时填写的邮箱' : '用户名'"
            :autocomplete="mode === 'email' ? 'email' : 'username'"
            maxlength="64"
          />
        </el-form-item>

        <el-form-item label="密码" prop="password">
          <el-input
            v-model="form.password"
            type="password"
            :prefix-icon="Lock"
            placeholder="密码"
            show-password
            autocomplete="current-password"
          />
        </el-form-item>

        <el-button
          type="primary"
          class="auth__submit"
          native-type="submit"
          :loading="loading"
          :disabled="loading"
        >
          登录
        </el-button>
      </el-form>

      <p class="auth__foot">
        还没有账号？
        <router-link class="auth__link" :to="{ name: 'register' }">注册一个</router-link>
      </p>

      <p class="auth__foot auth__foot--secondary">
        <router-link class="auth__link" :to="{ name: 'forgot-password' }">忘记密码？</router-link>
      </p>
    </el-card>
  </div>
</template>

<style scoped>
.auth {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: var(--mf-space-6);
}

.auth__card {
  width: 380px;
  max-width: 100%;
}

.auth__brand {
  display: flex;
  justify-content: center;
  margin-bottom: var(--mf-space-4);
}

/* 和顶栏 logo / favicon 同一套视觉 */
.auth__logo {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  font-size: 26px;
  font-weight: var(--mf-weight-medium);
  color: #fff;
  background: linear-gradient(160deg, #4a9eff, #0071e3);
  border-radius: var(--mf-radius-lg);
}

.auth__title {
  margin: 0 0 var(--mf-space-1);
  font-size: var(--mf-font-xl);
  font-weight: var(--mf-weight-medium);
  text-align: center;
  letter-spacing: -0.02em;
}

.auth__subtitle {
  margin: 0 0 var(--mf-space-5);
  font-size: var(--mf-font-sm);
  color: var(--mf-text-tertiary);
  text-align: center;
}

/* 切换条整行居中，和上下留白对齐 */
.auth__mode {
  display: flex;
  justify-content: center;
  width: 100%;
  margin-bottom: var(--mf-space-5);
}

.auth__submit {
  width: 100%;
}

.auth__foot {
  margin: var(--mf-space-4) 0 0;
  font-size: var(--mf-font-sm);
  color: var(--mf-text-tertiary);
  text-align: center;
}

/* 「忘记密码」单独一行，和上面那句拉开一点距离 */
.auth__foot--secondary {
  margin-top: var(--mf-space-2);
}

.auth__link {
  color: var(--mf-primary-text);
  text-decoration: none;
}

.auth__link:hover {
  text-decoration: underline;
}
</style>
