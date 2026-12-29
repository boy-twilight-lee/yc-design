<template>
  <div
    :class="[
      'yc-collapse',
      {
        'yc-collapse-bordered': bordered,
      },
    ]"
  >
    <slot />
  </div>
</template>

<script lang="ts" setup>
import { CollapseProps, CollapseEmits, CollapseSlots } from './type';
import { useCollapseContext } from './hooks';
defineOptions({
  name: 'Collapse',
});
defineSlots<CollapseSlots>();
const props = withDefaults(defineProps<CollapseProps>(), {
  activeKey: undefined,
  defaultActiveKey: () => [],
  accordion: false,
  showExpandIcon: true,
  expandIconPosition: 'left',
  bordered: true,
  destroyOnHide: false,
});
const emits = defineEmits<CollapseEmits>();
// 注入数据
useCollapseContext().provide(props, emits);
</script>

<style lang="less">
@import './style/collapse.less';
</style>
