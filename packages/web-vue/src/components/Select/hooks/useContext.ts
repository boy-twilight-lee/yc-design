import {
  computed,
  toRefs,
  Ref,
  useSlots,
  InjectionKey,
  provide as vueProvide,
  inject as vueInject,
} from 'vue';
import {
  SelectValue,
  SelectEmits,
  SelectProps as _SelectProps,
  SelectOptionValue,
} from '../type';
import { InputInstance } from '@/components/Input';
import { RecordType, Required } from '@shared/type';
import { isFunction, useControlValue } from '@shared/utils';
import useSelectOptions from './useSelectOptions';
import useSelectHotkeys from './useSelectHotkeys';

type SelectProps = Required<_SelectProps>;

// 初始化选择器的选项、搜索和键盘交互。
const createSelectContext = (
  props: RecordType,
  emits: SelectEmits,
  inputRef: Ref<InputInstance | undefined>
) => {
  const {
    popupVisible,
    defaultPopupVisible,
    modelValue,
    defaultValue,
    inputValue,
    defaultInputValue,
    multiple,
    fieldNames,
    limit,
    allowSearch,
    showExtraOptions,
    valueKey,
    hotkeys,
    options: provideOptions,
    showEmpty,
  } = toRefs(props as SelectProps);
  const { formatLabel, fallbackOption, filterOption } = props as SelectProps;
  // 同步选项面板的显示状态。
  const computedVisible = useControlValue<boolean>(
    popupVisible,
    defaultPopupVisible.value,
    (val) => {
      emits('update:popupVisible', val);
      emits('popup-visible-change', val);
    }
  );
  // 当前选项
  const computedValue = useControlValue<SelectValue>(
    modelValue,
    defaultValue.value ? defaultValue.value : multiple.value ? [] : '',
    (val) => {
      emits('change', val);
      emits('update:modelValue', val);
    },
    (val) => {
      if (multiple.value) {
        return Array.isArray(val) ? val : [val];
      }
      return val;
    }
  );
  // 输入框的值
  const computedInputValue = useControlValue<string>(
    inputValue,
    defaultInputValue.value,
    (val) => {
      emits('update:inputValue', val);
    }
  );
  // 将标准字段映射到业务选项的字段名。
  const fieldKey = computed(() => {
    const keys = [
      'id',
      'label',
      'value',
      'disabled',
      'tagProps',
      'render',
      'isFallbackOption',
    ];
    return Object.fromEntries(
      keys.map((key) => {
        return [key, fieldNames.value[key] ?? key];
      })
    );
  });
  // 获取选项的值
  const {
    options,
    renderOptions,
    createOptions,
    selectOptions,
    collectOption,
  } = useSelectOptions({
    computedValue,
    multiple,
    showExtraOptions,
    provideOptions,
    getValue,
    fallbackOption,
    formatLabel,
  });
  // 搜索为空的情况
  const isEmpty = computed(() => {
    if (!showEmpty.value) {
      return showEmpty.value;
    }
    if (!allowSearch.value) {
      return !options.value.length;
    }
    return options.value.every((item) => {
      return (
        !isFunction(filterOption) ||
        filterOption(computedInputValue.value, item)
      );
    });
  });
  // 初始化快捷键
  const { curIndex } = useSelectHotkeys({
    computedValue,
    computedVisible,
    hotkeys,
    limit,
    multiple,
    options,
    blur,
    emits,
  });
  // 获取value
  function getValue(value: SelectOptionValue): SelectOptionValue {
    return (value as RecordType)?.[valueKey.value] ?? value;
  }
  // 失焦
  function blur() {
    inputRef.value?.blur();
  }

  return {
    computedValue,
    computedInputValue,
    limit,
    multiple,
    curIndex,
    options,
    isEmpty,
    fieldKey,
    renderOptions,
    slots: useSlots(),
    filterOption,
    blur,
    getValue,
    emits,
    collectOption,
    computedVisible,
    selectOptions,
    createOptions,
  };
};

// 共享选择器的选项、搜索和键盘交互。
export type SelectContext = ReturnType<typeof createSelectContext>;
const SELECT_CONTEXT_KEY: InjectionKey<SelectContext> =
  Symbol('select-context');

// 由 Select 提供上下文，后代在缺少提供者时抛错。
export default function useSelectContext() {
  return {
    provide(...args: Parameters<typeof createSelectContext>): SelectContext {
      const context = createSelectContext(...args);
      vueProvide(SELECT_CONTEXT_KEY, context);
      return context;
    },
    inject(): SelectContext {
      const context = vueInject(SELECT_CONTEXT_KEY);
      if (!context) {
        throw new Error('SelectContext is not provided');
      }
      return context;
    },
  };
}
