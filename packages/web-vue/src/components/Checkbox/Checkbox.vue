<template>
  <label
    :class="[
      'yc-checkbox',
      {
        'yc-checkbox-disabled': computedDisabled,
        'yc-checkbox-unchecked': !computedChecked && !indeterminate,
        'yc-checkbox-indeterminate': !computedChecked && indeterminate,
        'yc-checkbox-checked': computedChecked,
      },
    ]"
  >
    <input
      type="checkbox"
      class="yc-checkbox-target"
      :value="value"
      :disabled="computedDisabled"
      :checked="computedChecked"
      @change="handleCollect"
    />
    <slot
      name="checkbox"
      :checked="computedChecked"
      :disabled="computedDisabled"
    >
      <icon-button
        :hover-size="24"
        :hoverable="!computedChecked && !computedDisabled"
      >
        <span class="yc-checkbox-icon">
          <icon-checkbox-checked :size="[8, 10]" />
        </span>
      </icon-button>
      <span v-if="$slots.default" class="yc-checkbox-label text-ellipsis">
        <slot />
      </span>
    </slot>
  </label>
</template>

<script lang="ts" setup>
import { toRefs, computed } from 'vue';
import { CheckboxProps, CheckboxEmits, CheckboxSlots } from './type';
import { hasProvider, useControlValue, isUndefined } from '@shared/utils';
import { useCheckboxContext, CHECKBOX_CONTEXT_KEY } from './hooks';
import { IconCheckboxChecked } from '@shared/icons';
import { IconButton } from '@shared/components';
defineOptions({
  name: 'Checkbox',
});
const $slots = defineSlots<CheckboxSlots>();
const props = withDefaults(defineProps<CheckboxProps>(), {
  modelValue: undefined,
  defaultChecked: false,
  disabled: false,
  value: '',
  indeterminate: false,
});
const emits = defineEmits<CheckboxEmits>();
const {
  modelValue,
  defaultChecked,
  value: checkboxValue,
  disabled,
} = toRefs(props);
// 分组时由复选框组管理选中集合，独立使用时管理布尔值。
const group = hasProvider(CHECKBOX_CONTEXT_KEY)
  ? useCheckboxContext().inject()
  : undefined;
// checkbox受控的值
const checked = useControlValue<boolean>(
  modelValue,
  defaultChecked.value,
  (val) => {
    emits('update:modelValue', val);
  }
);
// 用于显示的值
const computedChecked = computed(() => {
  return group
    ? group.computedValue.value.includes(checkboxValue.value)
    : checked.value;
});
// 达到组上限时保留已选项的取消操作。
const computedDisabled = computed(() => {
  if (!group) return disabled.value;
  const { disabled: groupDisabled, max, computedValue } = group;
  return (
    disabled.value ||
    groupDisabled.value ||
    (!isUndefined(max.value) &&
      !computedChecked.value &&
      computedValue.value.length >= max.value)
  );
});
// 处理check发生改变
const handleCollect = (e: Event) => {
  // 如果外面没有嵌套checkbox-group则执行收集就可以了
  if (!group) {
    const curChecked = (e.target as HTMLInputElement)?.checked;
    checked.value = curChecked;
    emits('change', curChecked, e);
  } else {
    const { computedValue } = group;
    computedValue.value = computedChecked.value
      ? computedValue.value.filter((item) => item != checkboxValue.value)
      : [...computedValue.value, checkboxValue.value];
  }
};
</script>

<style lang="less">
@import './style/checkbox.less';
</style>
