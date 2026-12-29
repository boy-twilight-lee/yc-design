import {
  toRefs,
  computed,
  InjectionKey,
  provide as vueProvide,
  inject as vueInject,
} from 'vue';
import {
  TransferEmits,
  TransferItemValue,
  TransferProps as _TransferProps,
} from '../type';
import { Required, RecordType } from '@shared/type';
import { useControlValue } from '@shared/utils';

type TransferProps = Required<_TransferProps>;

// 初始化穿梭框两侧的选项和勾选状态。
const createTransferContext = (props: RecordType, emits: TransferEmits) => {
  const {
    modelValue,
    defaultValue,
    selected,
    defaultSelected,
    data,
    oneWay,
    simple,
    sourceInputSearchProps,
    targetInputSearchProps,
    showSearch,
    showSelectAll,
    disabled,
    title,
  } = toRefs(props as TransferProps);
  // 按选项值索引源数据，供目标列表还原选项。
  const dataMap = computed(() => {
    return Object.fromEntries(data.value.map((item) => [item.value, item]));
  });
  // 计算的value
  const computedValue = useControlValue<TransferItemValue[]>(
    modelValue,
    defaultValue.value,
    (val) => {
      emits('update:modelValue', val);
      emits('change', val);
    }
  );
  // 记录已经移到目标侧的选项值。
  const computedValueMap = computed(() => {
    return new Map(
      (computedValue.value as TransferItemValue[]).map((item) => {
        return [item, item];
      })
    );
  });
  // 选中的value
  const computedSelected = useControlValue<TransferItemValue[]>(
    selected,
    defaultSelected.value,
    (val) => {
      emits('update:selected', val);
    }
  );
  // 源options
  const sourceOptions = computed(() => {
    return data.value.filter((item) => {
      return !computedValueMap.value.has(item.value as string);
    });
  });
  // 目标options
  const targetOptions = computed(() => {
    return (computedValue.value as string[]).map((item) => {
      return dataMap.value[item];
    });
  });
  // 数据checked
  const sourceChecked = computed(() => {
    return computedSelected.value.filter((item) => {
      return !computedValueMap.value.has(item);
    });
  });
  // 目标checked
  const targetChecked = computed(() => {
    return computedSelected.value.filter((item) => {
      return computedValueMap.value.has(item);
    });
  });

  return {
    computedValue,
    computedSelected,
    targetChecked,
    sourceChecked,
    sourceOptions,
    targetOptions,
    oneWay,
    simple,
    sourceInputSearchProps,
    targetInputSearchProps,
    showSearch,
    showSelectAll,
    disabled,
    title,
    emits,
  };
};

// 共享穿梭框两侧的选项和勾选状态。
export type TransferContext = ReturnType<typeof createTransferContext>;
const TRANSFER_CONTEXT_KEY: InjectionKey<TransferContext> =
  Symbol('transfer-context');

// 由 Transfer 提供上下文，后代在缺少提供者时抛错。
export default function useTransferContext() {
  return {
    provide(
      ...args: Parameters<typeof createTransferContext>
    ): TransferContext {
      const context = createTransferContext(...args);
      vueProvide(TRANSFER_CONTEXT_KEY, context);
      return context;
    },
    inject(): TransferContext {
      const context = vueInject(TRANSFER_CONTEXT_KEY);
      if (!context) {
        throw new Error('TransferContext is not provided');
      }
      return context;
    },
  };
}
