import {
  InjectionKey,
  provide as vueProvide,
  inject as vueInject,
  Ref,
  computed,
  toRefs,
} from 'vue';
import { BasePickerEmits, DatePickerValue } from '../type';
import { RecordType } from '@shared/type';

// 初始化日期输入框的显示值和清除动作。
const createPickerInputContext = (
  input: {
    computedValue: Ref<DatePickerValue | DatePickerValue[]>;
    computedVisible: Ref<boolean>;
    formatValue: Ref<string>;
    emits: BasePickerEmits;
  },
  props: RecordType
) => {
  const { computedVisible, computedValue, formatValue, emits } = input;
  const { allowClear, disabled } = toRefs(props);

  return {
    computedVisible,
    formatValue,
    props,
    showClearBtn: computed(() => {
      return !!computedValue.value && allowClear.value && !disabled.value;
    }),
    onClear: () => {
      computedValue.value = '';
      emits('clear');
    },
  };
};

// 共享日期输入框的显示值和清除动作。
export type PickerInputContext = ReturnType<typeof createPickerInputContext>;
const PICKER_INPUT_CONTEXT: InjectionKey<PickerInputContext> = Symbol(
  'date-picker-context'
);

// 由 DatePicker 提供上下文，后代在缺少提供者时抛错。
export default function usePickerInputContext() {
  return {
    provide(
      ...args: Parameters<typeof createPickerInputContext>
    ): PickerInputContext {
      const context = createPickerInputContext(...args);
      vueProvide(PICKER_INPUT_CONTEXT, context);
      return context;
    },
    inject(): PickerInputContext {
      const context = vueInject(PICKER_INPUT_CONTEXT);
      if (!context) {
        throw new Error('PickerInputContext is not provided');
      }
      return context;
    },
  };
}
