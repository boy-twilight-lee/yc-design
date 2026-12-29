<template>
  <div
    :class="[
      'yc-dropdown-group-title',
      'text-ellipsis',
      `yc-dropdown-group-title-theme-${theme}`,
    ]"
  >
    <slot name="title">
      {{ title }}
    </slot>
  </div>
  <slot />
</template>

<script lang="ts" setup>
import { DgroupProps, DgroupSlots } from './type';
import { hasProvider } from '@shared/utils';
import { useMenuContext, MENU_CONTEXT_KEY } from '@/components/Menu';
defineOptions({
  name: 'Dgroup',
});
defineSlots<DgroupSlots>();
defineProps<DgroupProps>();
// 菜单内的分组继承主题，普通下拉分组使用亮色。
const theme = hasProvider(MENU_CONTEXT_KEY)
  ? useMenuContext().inject().theme
  : 'light';
</script>

<style lang="less">
@import './style/dgroup.less';
</style>
