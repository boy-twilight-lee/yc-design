import {
  InjectionKey,
  provide as vueProvide,
  inject as vueInject,
  toRefs,
  computed,
} from 'vue';
import { LayoutSiderEmits, LayoutSiderProps } from '../type';
import { Required, RecordType } from '@shared/type';
import { useControlValue } from '@shared/utils';

// 初始化侧边栏的主题和折叠状态。
const createLayoutContext = (props: RecordType, emits: LayoutSiderEmits) => {
  const { collapsed, defaultCollapsed, theme } = toRefs(
    props as Required<LayoutSiderProps>
  );
  // 受控的收缩
  const computedCollapsed = useControlValue<boolean>(
    collapsed,
    defaultCollapsed.value,
    (val) => {
      emits('update:collapsed', val);
    }
  );
  // 未指定主题时，侧边栏和菜单均显示亮色。
  const mergeTheme = computed(() => theme.value || 'light');

  return {
    theme: mergeTheme,
    collapsed: computedCollapsed,
    computedCollapsed,
  };
};

// 共享侧边栏的主题和折叠状态。
export type LayoutContext = ReturnType<typeof createLayoutContext>;
export const LAYOUT_CONTEXT_KEY: InjectionKey<LayoutContext> =
  Symbol('LAYOUT-CONTEXT');

// 由 LayoutSider 提供上下文，后代在缺少提供者时抛错。
export default function useLayoutContext() {
  return {
    provide(...args: Parameters<typeof createLayoutContext>): LayoutContext {
      const context = createLayoutContext(...args);
      vueProvide(LAYOUT_CONTEXT_KEY, context);
      return context;
    },
    inject(): LayoutContext {
      const context = vueInject(LAYOUT_CONTEXT_KEY);
      if (!context) {
        throw new Error('LayoutContext is not provided');
      }
      return context;
    },
  };
}
