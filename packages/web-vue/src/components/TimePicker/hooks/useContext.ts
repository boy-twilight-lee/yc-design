import {
  ref,
  toRefs,
  computed,
  InjectionKey,
  provide as vueProvide,
  inject as vueInject,
  nextTick,
} from 'vue';
import {
  TimePickerEmits,
  TimePickerProps as _TimePickerProps,
  TimeUnit,
} from '../type';
import { RecordType, Required } from '@shared/type';
import {
  useControlValue,
  isArray,
  useI18n,
  isValidTimeRange,
} from '@shared/utils';

type TimePickerProps = Required<_TimePickerProps>;

// 初始化时间面板的候选值和输入状态。
const createTimePickerContext = (props: RecordType, emits: TimePickerEmits) => {
  const {
    modelValue,
    defaultValue,
    popupVisible,
    defaultPopupVisible,
    disabled,
    readonly,
    allowClear,
    format,
    type,
    disableConfirm,
    hideDisabledOptions,
    step,
    hideTrigger,
    watchValueChange,
    scrollbarProps,
    placeholder: _placeholder,
  } = toRefs(props as TimePickerProps);
  const { disabledHours, disabledMinutes, disabledSeconds } =
    props as TimePickerProps;
  // 国际化
  const { t } = useI18n();
  // 计算的值
  const computedValue = useControlValue(
    modelValue,
    defaultValue.value,
    (val) => {
      emits('update:modelValue', val);
    }
  );
  // 当前的index
  const curIndex = ref<number>(0);
  // 设置value
  const curValue = ref<number[]>([]);
  // 计算的visible
  const computedVisible = useControlValue<boolean>(
    popupVisible,
    defaultPopupVisible.value,
    (val) => {
      emits('update:popupVisible', val);
      emits('popup-visible-change', val);
    }
  );
  // 允许清除
  const showClearBtn = computed(() => {
    const base = !disabled.value && !readonly.value && allowClear.value;
    if (isArray(computedValue.value)) {
      return computedValue.value[0] && computedValue.value[1] && base;
    } else {
      return computedValue.value && base;
    }
  });
  // 渲染column
  const timeColumn = computed<TimeUnit[]>(() => {
    const formatStr = format.value.toLowerCase().replace(/[^a-z]/g, '');
    const units: TimeUnit[] = [];
    if (formatStr.includes('h')) units.push('hour');
    if (formatStr.includes('m')) units.push('minute');
    if (formatStr.includes('s')) units.push('second');
    return units.length > 0 ? units : ['hour', 'minute', 'second'];
  });
  // 渲染columnsvalue
  const timeColumnCells = computed(() => {
    return timeColumn.value.map((unit) => {
      const unitStep = step.value?.[unit] || 1;
      const cellCount = Math.ceil((unit === 'hour' ? 24 : 60) / unitStep);
      return {
        unit,
        cells: Array.from({ length: cellCount }, (_, i) => {
          const value = i * unitStep;
          return {
            label: `${value <= 9 ? '0' : ''}${value}`,
            value: value,
          };
        }),
      };
    });
  });
  // 未指定提示内容时按时间选择模式取翻译。
  const placeholder = computed(() => {
    return (
      _placeholder.value ??
      t(
        `datePicker.${type.value == 'time-range' ? 'rangePlaceholder.time' : 'placeholder.time'}`
      )
    );
  });
  // 按时间输入框顺序保留元素引用。
  const inputRefs = ref<HTMLInputElement[]>([]);
  // 处理时间禁用
  const disabledTime = (value: number, unit: TimeUnit) => {
    if (unit == 'hour') {
      return disabledHours?.()?.includes(value);
    } else if (unit == 'minute') {
      return disabledMinutes?.(...curValue.value)?.includes(value);
    } else {
      return disabledSeconds?.(...curValue.value)?.includes(value);
    }
  };
  // 处理清除
  const handleClear = () => {
    computedValue.value = type.value == 'time-range' ? [] : '';
    emits('clear');
  };
  // 处理打开picker
  const handleOpen = async (i: number) => {
    curIndex.value = i;
    await nextTick();
    computedVisible.value = true;
  };
  // 处理点击到外面
  const handleClickOutSide = () => {
    computedVisible.value = false;
    if (!isArray(computedValue.value)) {
      return;
    }
    const startTime = computedValue.value[0] as string;
    const endTime = computedValue.value[1] as string;
    if (!startTime || !endTime) {
      return (computedValue.value = []);
    }
    if (isValidTimeRange(startTime, endTime, format.value)) {
      return;
    }
    computedValue.value = [endTime, startTime];
  };

  return {
    computedValue,
    computedVisible,
    timeColumn,
    timeColumnCells,
    curValue,
    format,
    type,
    curIndex,
    inputRefs,
    hideTrigger,
    disableConfirm,
    watchValueChange,
    hideDisabledOptions,
    scrollbarProps,
    disabledTime,
    showClearBtn,
    readonly,
    disabled,
    placeholder,
    handleClear,
    handleOpen,
    handleClickOutSide,
  };
};

// 共享时间面板的候选值和输入状态。
export type TimePickerContext = ReturnType<typeof createTimePickerContext>;
const TIME_PICKER_CONTEXT_KEY: InjectionKey<TimePickerContext> = Symbol(
  'time-picker-context'
);

// 由 TimePicker 提供上下文，后代在缺少提供者时抛错。
export default function useTimePickerContext() {
  return {
    provide(
      ...args: Parameters<typeof createTimePickerContext>
    ): TimePickerContext {
      const context = createTimePickerContext(...args);
      vueProvide(TIME_PICKER_CONTEXT_KEY, context);
      return context;
    },
    inject(): TimePickerContext {
      const context = vueInject(TIME_PICKER_CONTEXT_KEY);
      if (!context) {
        throw new Error('TimePickerContext is not provided');
      }
      return context;
    },
  };
}
