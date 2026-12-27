<script setup lang="ts">
/**
 * 列表页外壳：标题区 + 内容插槽 + 底部分页。
 *
 * 四个列表页（简历 / 职位 / 模拟面试 / 知识库）原来各写了一遍相同的
 * `mf-list-page` + `mf-page-head` + `el-pagination` 骨架，分页参数与
 * 边距容易改漏；这里统一收口，页面只负责标题文案、右侧操作与列表内容。
 */
withDefaults(
  defineProps<{
    title: string
    subtitle?: string
    total: number
    page: number
    pageSize: number
    pageSizes?: number[]
    /** 为 false 时不渲染分页（如职位页的看板/日历模式、面试页的错题本模式） */
    pager?: boolean
  }>(),
  { subtitle: '', pageSizes: () => [12, 24, 48], pager: true },
)

const emit = defineEmits<{
  'update:page': [page: number]
  'update:pageSize': [pageSize: number]
  change: []
}>()
</script>

<template>
  <div class="mf-list-page">
    <header v-reveal="{ duration: 480 }" class="mf-page-head">
      <div>
        <h1 class="mf-page-title">{{ title }}</h1>
        <p v-if="subtitle" class="mf-page-sub">{{ subtitle }}</p>
      </div>

      <div v-if="$slots.actions" class="mf-page-actions">
        <slot name="actions" />
      </div>
    </header>

    <slot />

    <el-pagination
      v-if="pager && total > pageSize"
      :current-page="page"
      :page-size="pageSize"
      :total="total"
      :page-sizes="pageSizes"
      layout="total, sizes, prev, pager, next"
      class="page__pager"
      @update:current-page="emit('update:page', $event)"
      @update:page-size="emit('update:pageSize', $event)"
      @change="emit('change')"
    />
  </div>
</template>

<style scoped>
.page__pager {
  justify-content: flex-end;
}
</style>
