<template>
  <div
    :class="[
      'yc-transfer',
      {
        'yc-transfer-simple': simple,
        'yc-transfer-has-search': showSearch,
      },
    ]"
  >
    <!-- target -->
    <transfer-panel type="source">
      <template v-if="$slots['source-title']" #source-title="scope">
        <slot name="source-title" v-bind="scope" />
      </template>
      <template v-if="$slots['source']" #source="scope">
        <slot name="source" v-bind="scope" />
      </template>
      <template v-if="$slots['item']" #item="scope">
        <slot name="item" v-bind="scope" />
      </template>
    </transfer-panel>
    <!-- operations -->
    <div v-if="!simple" class="yc-transfer-operations">
      <!-- to-target -->
      <yc-button
        :disabled="!sourceChecked.length || disabled"
        shape="circle"
        @click="handleAdd"
      >
        <template #icon>
          <slot name="to-target-icon">
            <icon-arrow-right />
          </slot>
        </template>
      </yc-button>
      <!-- to-source -->
      <yc-button
        v-if="!oneWay"
        :disabled="!targetChecked.length || disabled"
        shape="circle"
        @click="handleDel"
      >
        <template #icon>
          <slot name="to-source-icon">
            <icon-arrow-right :rotate="180" />
          </slot>
        </template>
      </yc-button>
    </div>
    <!-- target -->
    <transfer-panel type="target">
      <template v-if="$slots['target-title']" #target-title="scope">
        <slot name="source-title" v-bind="scope" />
      </template>
      <template v-if="$slots['target']" #target="scope">
        <slot name="source" v-bind="scope" />
      </template>
      <template v-if="$slots['item']" #item="scope">
        <slot name="item" v-bind="scope" />
      </template>
    </transfer-panel>
  </div>
</template>

<script lang="ts" setup>
import { TransferProps, TransferEmits, TransferSlots } from './type';
import { useTransferContext } from './hooks';
import { IconArrowRight } from '@shared/icons';
import TransferPanel from './TransferPanel.vue';
import YcButton from '@/components/Button';
defineOptions({
  name: 'Transfer',
});
const $slots = defineSlots<TransferSlots>();
const props = withDefaults(defineProps<TransferProps>(), {
  data: () => [],
  modelValue: undefined,
  defaultValue: () => [],
  selected: undefined,
  defaultSelected: () => [],
  disabled: false,
  simple: false,
  oneWay: false,
  showSearch: false,
  showSelectAll: true,
  title: () => ['Source', 'Target'],
  sourceInputSearchProps: () => {
    return {};
  },
  targetInputSearchProps: () => {
    return {};
  },
});
const emits = defineEmits<TransferEmits>();
// 注入数据
const { computedValue, targetChecked, computedSelected, sourceChecked } =
  useTransferContext().provide(props, emits);
// 处理添加
const handleAdd = () => {
  const checked = [...sourceChecked.value];
  computedValue.value = [...computedValue.value, ...sourceChecked.value];
  computedSelected.value = computedSelected.value.filter(
    (item) => !checked.includes(item)
  );
};
// 处理删除
const handleDel = () => {
  const checked = [...targetChecked.value];
  computedValue.value = computedValue.value.filter(
    (item) => !checked.includes(item)
  );
  computedSelected.value = computedSelected.value.filter(
    (item) => !checked.includes(item)
  );
};
</script>

<style lang="less">
@import './style/transfer.less';
</style>
