import {
  toRefs,
  computed,
  InjectionKey,
  provide as vueProvide,
  inject as vueInject,
} from 'vue';
import {
  CheckboxGroupProps as _CheckboxGroupProps,
  CheckboxValue,
  CheckboxGroupEmits,
} from '../type';
import { RecordType, Required } from '@shared/type';
import { useControlValue, isObject } from '@shared/utils';

type CheckboxGroupProps = Required<_CheckboxGroupProps>;

// 初始化复选框组的选项和选择限制。
const createCheckboxContext = (
  props: RecordType,
  emits: CheckboxGroupEmits
) => {
  const {
    modelValue,
    defaultValue,
    disabled,
    max,
    options: _options,
  } = toRefs(props as CheckboxGroupProps);
  // 受控值
  const computedValue = useControlValue<CheckboxValue[]>(
    modelValue,
    defaultValue.value,
    (val) => {
      emits('update:modelValue', val);
      emits('change', val);
    }
  );
  // 将外部选项转换为子项使用的结构。
  const options = computed(() => {
    return _options.value.map((item) => {
      return isObject(item) ? item : { label: item, value: item };
    }) as RecordType[];
  });

  return {
    computedValue,
    max,
    disabled,
    options,
  };
};

// 共享复选框组的选项和选择限制。
export type CheckboxContext = ReturnType<typeof createCheckboxContext>;
export const CHECKBOX_CONTEXT_KEY: InjectionKey<CheckboxContext> =
  Symbol('checkbox-context');

// 由 CheckboxGroup 提供上下文，后代在缺少提供者时抛错。
export default function useCheckboxContext() {
  return {
    provide(
      ...args: Parameters<typeof createCheckboxContext>
    ): CheckboxContext {
      const context = createCheckboxContext(...args);
      vueProvide(CHECKBOX_CONTEXT_KEY, context);
      return context;
    },
    inject(): CheckboxContext {
      const context = vueInject(CHECKBOX_CONTEXT_KEY);
      if (!context) {
        throw new Error('CheckboxContext is not provided');
      }
      return context;
    },
  };
}
