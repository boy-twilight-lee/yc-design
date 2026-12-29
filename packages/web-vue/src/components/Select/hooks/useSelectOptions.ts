import { ref, computed, Ref, onMounted, reactive } from 'vue';
import {
  SelectProps,
  OptionProps,
  SelectValue,
  SelectOption,
  SelectOptionData,
  SelectOptionValue,
} from '../type';
import { RecordType } from '@shared/type';
import { isNull, isObject, isString, isUndefined, nanoid } from '@shared/utils';

export default (params: {
  multiple: Ref<boolean>;
  computedValue: Ref<SelectValue>;
  provideOptions: Ref<SelectOption[]>;
  showExtraOptions: Ref<boolean>;
  getValue: (value: SelectOptionValue) => SelectOptionValue;
  fallbackOption?: SelectProps['fallbackOption'];
  formatLabel?: SelectProps['formatLabel'];
}) => {
  const {
    computedValue,
    multiple,
    provideOptions,
    showExtraOptions,
    getValue,
    fallbackOption,
    formatLabel,
  } = params;
  // optionMap
  const optionMap = reactive<Map<string, RecordType>>(new Map());
  // 所有的options
  const options = computed(() => [...optionMap.values()]);
  // 创建的options
  const createOptions = ref<SelectOptionData[]>([]);
  // fallbackoption
  const fallbackOptions = computed(() => {
    if (!fallbackOption) return [];
    return selectValue.value
      .filter((v) => !options.value.find((item) => getValue(item.value) == v))
      .map((v: SelectValue) => {
        const target = fallbackOption(v);
        return {
          ...(target || {}),
          isFallbackOption: true,
        };
      });
  });
  // 基础值在渲染前统一转换为对象，支持按自定义字段取值。
  const renderOptions = computed<RecordType[]>(() => {
    return [
      ...provideOptions.value,
      ...createOptions.value,
      ...(showExtraOptions.value ? fallbackOptions.value : []),
    ].map((item) => {
      const option = isObject(item) ? item : { label: item, value: item };
      return {
        id: nanoid(),
        ...option,
      };
    });
  });
  // 选中的value
  const selectValue = computed(() => {
    const value = multiple.value ? computedValue.value : [computedValue.value];
    return (value as RecordType[])
      .map((item) => getValue(item))
      .filter((v) => !isEmpty(v));
  });
  // 选中的值
  const selectOptions = computed(() => {
    const opts = [...options.value, ...fallbackOptions.value];
    // 计算input-tag需要显示的值
    return selectValue.value.map((v) => {
      const option = (opts.find((item) => getValue(item.value) == v) ||
        {}) as SelectOptionData;
      return {
        ...option,
        id: `${v}`,
        label: option ? (formatLabel?.(option) ?? option?.label) : v,
      };
    });
  });
  // 一个值是否是空
  const isEmpty = (val: any) => {
    return isUndefined(val) || isNull(val) || (isString(val) && !val.length);
  };
  // 收集option
  const collectOption = (props: RecordType, optionLabel: Ref<string>) => {
    if (props.isFallbackOption) return;
    const id = nanoid();
    // 挂载的时候收集option
    onMounted(() => {
      const value = `${getValue(props.value)}`;
      optionMap.set(id, {
        ...props,
        label: optionLabel.value,
        value: value ? props.value : optionLabel.value,
      } as OptionProps);
    });
  };
  return {
    options,
    createOptions,
    renderOptions,
    selectOptions,
    collectOption,
  };
};
