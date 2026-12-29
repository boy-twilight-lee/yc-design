import {
  toRefs,
  computed,
  InjectionKey,
  provide as vueProvide,
  inject as vueInject,
} from 'vue';
import {
  RadioGroupProps as _RadioGroupProps,
  RadioGroupEmits,
  RadioValue,
  RadioOption,
} from '../type';
import { Required, RecordType } from '@shared/type';
import { isObject, useControlValue, getGlobalConfig } from '@shared/utils';

type RadioGroupProps = Required<_RadioGroupProps>;

// 初始化单选框组的选项和选中值。
const createRadioContext = (props: RecordType, emits: RadioGroupEmits) => {
  const {
    modelValue,
    defaultValue,
    disabled,
    type,
    options: _options,
  } = toRefs(props as RadioGroupProps);
  // 获取全局配置
  const { size } = getGlobalConfig(props);
  // 受控值
  const computedValue = useControlValue<RadioValue>(
    modelValue,
    defaultValue.value,
    (val) => {
      emits('update:modelValue', val);
      emits('change', val);
    }
  );
  // 将外部选项转换为子项使用的结构。
  const options = computed(() => {
    return _options.value.map((item: RadioOption) => {
      return isObject(item)
        ? item
        : {
            label: item,
            value: item,
          };
    }) as RecordType[];
  });

  return {
    computedValue,
    type,
    disabled,
    size,
    emits,
    options,
  };
};

// 共享单选框组的选项和选中值。
export type RadioContext = ReturnType<typeof createRadioContext>;
export const RADIO_CONTEXT_KEY: InjectionKey<RadioContext> =
  Symbol('radio-context');

// 由 RadioGroup 提供上下文，后代在缺少提供者时抛错。
export default function useRadioContext() {
  return {
    provide(...args: Parameters<typeof createRadioContext>): RadioContext {
      const context = createRadioContext(...args);
      vueProvide(RADIO_CONTEXT_KEY, context);
      return context;
    },
    inject(): RadioContext {
      const context = vueInject(RADIO_CONTEXT_KEY);
      if (!context) {
        throw new Error('RadioContext is not provided');
      }
      return context;
    },
  };
}
