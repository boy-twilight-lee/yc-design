import {
  ref,
  toRefs,
  useSlots,
  computed,
  InjectionKey,
  provide as vueProvide,
  inject as vueInject,
} from 'vue';
import { DescData, DescriptionsProps as _DescriptionsProps } from '../type';
import { RecordType, Required, BreakpointName } from '@shared/type';
import {
  mediaQueryHandler,
  getBreakpointValue,
  getGlobalConfig,
  findComponentsFromVnodes,
} from '@shared/utils';
import YcDescriptionsItem from '../DescriptionsItem.vue';

type DescriptionsProps = Required<_DescriptionsProps>;

// 初始化描述列表的数据与布局。
const createDescriptionsContext = (props: RecordType) => {
  const {
    data: _data,
    column: _column,
    layout,
    labelStyle,
    valueStyle,
    bordered,
    align,
  } = toRefs(props as DescriptionsProps);
  // 获取全局配置
  const { size } = getGlobalConfig(props);
  // 获取插槽内item
  const slots = useSlots();
  // 查找所有的descriptionItems
  const data = computed(() => {
    const nodes = findComponentsFromVnodes(
      slots.default?.() || [],
      YcDescriptionsItem.name as string
    );
    if (!nodes.length) return _data.value;
    return nodes.map((node) => {
      return {
        label: node.children?.label ?? node.props?.label,
        value: node.children?.default,
        span: node.props?.span,
      } as DescData;
    });
  });
  // 记录当前屏幕断点。
  const breakpoint = ref<BreakpointName>('xxl');
  // 根据当前断点计算每行的列数。
  const column = computed(() => {
    return getBreakpointValue(breakpoint.value, _column.value, 3) as number;
  });
  // 媒体查询器
  mediaQueryHandler((name) => {
    breakpoint.value = name;
  });

  return {
    size,
    bordered,
    align,
    labelStyle,
    valueStyle,
    slots,
    data,
    column,
    layout,
  };
};

// 共享描述列表的数据与布局。
export type DescriptionsContext = ReturnType<typeof createDescriptionsContext>;
const DESCRIPTIONS_CONTEXT_KEY: InjectionKey<DescriptionsContext> = Symbol(
  'description-context-key'
);

// 由 Descriptions 提供上下文，后代在缺少提供者时抛错。
export default function useDescriptionsContext() {
  return {
    provide(
      ...args: Parameters<typeof createDescriptionsContext>
    ): DescriptionsContext {
      const context = createDescriptionsContext(...args);
      vueProvide(DESCRIPTIONS_CONTEXT_KEY, context);
      return context;
    },
    inject(): DescriptionsContext {
      const context = vueInject(DESCRIPTIONS_CONTEXT_KEY);
      if (!context) {
        throw new Error('DescriptionsContext is not provided');
      }
      return context;
    },
  };
}
