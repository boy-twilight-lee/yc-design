<template>
  <label
    :class="[
      `yc-radio-button-size-${size}`,
      `yc-radio${computedType == 'radio' ? '' : '-button'}`,
      `yc-radio-${checked ? 'checked' : 'unchecked'}`,
      {
        'yc-radio-disabled': computedDisabled,
      },
    ]"
    @click="handleChange"
  >
    <input
      type="radio"
      class="yc-radio-target"
      :value="value"
      :checked="<boolean>checked"
      :disabled="computedDisabled"
    />
    <slot name="radio" :checked="<boolean>checked" :disabled="computedDisabled">
      <template v-if="computedType == 'radio'">
        <icon-button
          :hover-size="24"
          :hoverable="!checked && !computedDisabled"
        >
          <span class="yc-radio-icon"> </span>
        </icon-button>
        <span v-if="$slots.default" class="yc-radio-label text-ellipsis">
          <slot />
        </span>
      </template>
      <span v-else class="yc-radio-button-content">
        <slot />
      </span>
    </slot>
  </label>
</template>

<script lang="ts" setup>
import { toRefs, computed } from 'vue';
import { RadioProps, RadioEmits, RadioSlots, RadioValue } from './type';
import { useRadioContext, RADIO_CONTEXT_KEY } from './hooks';
import { hasProvider, useControlValue } from '@shared/utils';
import { IconButton } from '@shared/components';
defineOptions({
  name: 'Radio',
});
const $slots = defineSlots<RadioSlots>();
const props = withDefaults(defineProps<RadioProps>(), {
  modelValue: undefined,
  defaultChecked: false,
  disabled: false,
  value: true,
  type: undefined,
});
const emits = defineEmits<RadioEmits>();
const {
  modelValue,
  defaultChecked,
  value: radioValue,
  disabled,
  type,
} = toRefs(props);
// 单选框组统一管理选中值和尺寸，独立单选框使用自身的受控值。
const group = hasProvider(RADIO_CONTEXT_KEY)
  ? useRadioContext().inject()
  : undefined;
const size = computed(() => group?.size.value ?? 'medium');
const computedValue = useControlValue<RadioValue>(
  modelValue,
  defaultChecked.value,
  (val) => {
    emits('update:modelValue', val);
  }
);
// 用于显示的值
const checked = computed(() => {
  return group
    ? group.computedValue.value == radioValue.value
    : computedValue.value;
});
// 计算的disabled
const computedDisabled = computed(() => {
  return disabled.value || (group?.disabled.value ?? false);
});
// 计算的type
const computedType = computed(() => {
  return type.value ?? group?.type.value ?? 'radio';
});
// 处理check发生改变
const handleChange = (e: Event) => {
  if (computedDisabled.value) return;
  if (group) {
    group.computedValue.value = radioValue.value;
  } else {
    computedValue.value = radioValue.value;
    emits('change', radioValue.value, e);
  }
};
</script>

<style lang="less">
@import './style/radio.less';
</style>
