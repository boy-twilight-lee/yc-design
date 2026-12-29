import {
  toRefs,
  InjectionKey,
  provide as vueProvide,
  inject as vueInject,
  ref,
  Ref,
  computed,
  Slots,
} from 'vue';
import {
  TabPaneProps as _TabPaneProps,
  TabsProps as _TabsProps,
  TabKey,
  TabsEmits,
} from '../type';
import { RecordType, Required } from '@shared/type';
import { useControlValue, getGlobalConfig } from '@shared/utils';

type TabsProps = Required<_TabsProps>;
type TabPaneProps = Required<_TabPaneProps>;
export type PaneNode = {
  slots: Slots;
} & TabPaneProps;

// 初始化页签列表和当前选中项。
const createTabsContext = (
  props: RecordType,
  emits: TabsEmits,
  listRef: Ref<HTMLDivElement | undefined>
) => {
  const { size } = getGlobalConfig(props);
  const {
    activeKey,
    defaultActiveKey,
    position,
    trigger,
    autoSwitch,
    type,
    editable,
    headerPadding,
    destoryOnHide,
    direction: _direction,
  } = toRefs(props as TabsProps);
  // 当前活跃的key
  const computedActiveKey = useControlValue<TabKey>(
    activeKey,
    defaultActiveKey.value,
    (val) => {
      emits('update:activeKey', val);
    }
  );
  // 按页签顺序记录标题元素，供指示条定位。
  const titleRefs = ref<HTMLSpanElement[]>([]);
  // 按页签顺序记录标签元素，供滚动定位。
  const tabRefs = ref<HTMLDivElement[]>([]);
  // 方向
  const direction = computed(() => {
    if (['top', 'bottom'].includes(position.value)) {
      return 'horizontal';
    } else if (['left', 'right'].includes(position.value)) {
      return 'vertical';
    }
    return _direction.value;
  });

  return {
    computedActiveKey,
    editable,
    direction,
    trigger,
    type,
    destoryOnHide,
    position,
    headerPadding,
    size,
    listRef,
    titleRefs,
    tabRefs,
    emits,
    autoSwitch,
  };
};

// 共享页签列表和当前选中项。
export type TabsContext = ReturnType<typeof createTabsContext>;
const TABS_CONTEXT_KEY: InjectionKey<TabsContext> = Symbol('tabs-context');

// 由 Tabs 提供上下文，后代在缺少提供者时抛错。
export default function useTabsContext() {
  return {
    provide(...args: Parameters<typeof createTabsContext>): TabsContext {
      const context = createTabsContext(...args);
      vueProvide(TABS_CONTEXT_KEY, context);
      return context;
    },
    inject(): TabsContext {
      const context = vueInject(TABS_CONTEXT_KEY);
      if (!context) {
        throw new Error('TabsContext is not provided');
      }
      return context;
    },
  };
}
