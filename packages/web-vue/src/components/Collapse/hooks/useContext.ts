import {
  toRefs,
  useSlots,
  InjectionKey,
  provide as vueProvide,
  inject as vueInject,
} from 'vue';
import {
  CollapseProps as _CollapseProps,
  CollapseEmits,
  CollapseValue,
} from '../type';
import { RecordType, Required } from '@shared/type';
import { useControlValue } from '@shared/utils';

type CollapseProps = Required<_CollapseProps>;

// 初始化折叠面板的展开项和显示配置。
const createCollapseContext = (props: RecordType, emits: CollapseEmits) => {
  const {
    activeKey,
    defaultActiveKey,
    accordion,
    expandIconPosition,
    showExpandIcon,
    destroyOnHide,
  } = toRefs(props as CollapseProps);
  // 插槽对象
  const slots = useSlots();
  // 受控的key
  const computedActiveKey = useControlValue<CollapseValue[]>(
    activeKey,
    defaultActiveKey.value,
    (val) => {
      emits('update:activekey', val);
      emits('change', val);
    }
  );

  return {
    computedActiveKey,
    accordion,
    expandIconPosition,
    showExpandIcon,
    destroyOnHide,
    slots,
  };
};

// 共享折叠面板的展开项和显示配置。
export type CollapseContext = ReturnType<typeof createCollapseContext>;
const COLLAPSE_CONTEXT_KEY: InjectionKey<CollapseContext> =
  Symbol('collapse-context');

// 由 Collapse 提供上下文，后代在缺少提供者时抛错。
export default function useCollapseContext() {
  return {
    provide(
      ...args: Parameters<typeof createCollapseContext>
    ): CollapseContext {
      const context = createCollapseContext(...args);
      vueProvide(COLLAPSE_CONTEXT_KEY, context);
      return context;
    },
    inject(): CollapseContext {
      const context = vueInject(COLLAPSE_CONTEXT_KEY);
      if (!context) {
        throw new Error('CollapseContext is not provided');
      }
      return context;
    },
  };
}
