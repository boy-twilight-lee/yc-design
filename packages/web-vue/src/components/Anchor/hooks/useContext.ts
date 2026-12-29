import {
  ref,
  toRefs,
  Ref,
  computed,
  useSlots,
  InjectionKey,
  provide as vueProvide,
  inject as vueInject,
} from 'vue';
import { AnchorProps as _AnchorProps } from '../type';
import { RecordType, Required } from '@shared/type';
import {
  getElement,
  findFirstScrollableParent,
  findComponentsFromVnodes,
  isUndefined,
} from '@shared/utils';
import AnchorLink from '../AnchorLink.vue';

type AnchorProps = Required<_AnchorProps>;

// 初始化锚点列表的链接和滚动定位。
const createAnchorContext = (
  props: RecordType,
  listRef: Ref<HTMLDivElement | undefined>
) => {
  const {
    changeHash,
    smooth,
    boundary,
    lineLess,
    scrollContainer: _scrollContainer,
  } = toRefs(props as AnchorProps);
  // 插槽
  const slots = useSlots();
  // 当前的link
  const curHref = ref<string>('');
  // 从插槽收集锚点链接，供列表定位。
  const hrefs = computed(() => {
    const nodes = findComponentsFromVnodes(
      slots.default?.() || [],
      AnchorLink.name as string
    );
    return nodes.map((node) => node.props?.href);
  });
  // 滚动容器
  const scrollContainer = computed(() => {
    return isUndefined(_scrollContainer.value)
      ? findFirstScrollableParent(listRef.value)
      : getElement(_scrollContainer.value);
  });

  return {
    changeHash,
    smooth,
    boundary,
    lineLess,
    curHref,
    scrollContainer,
    hrefs,
  };
};

// 共享锚点列表的链接和滚动定位。
export type AnchorContext = ReturnType<typeof createAnchorContext>;
const ANCHOR_CONTEXT_KEY: InjectionKey<AnchorContext> =
  Symbol('anchor-context');

// 由 Anchor 提供上下文，后代在缺少提供者时抛错。
export default function useAnchorContext() {
  return {
    provide(...args: Parameters<typeof createAnchorContext>): AnchorContext {
      const context = createAnchorContext(...args);
      vueProvide(ANCHOR_CONTEXT_KEY, context);
      return context;
    },
    inject(): AnchorContext {
      const context = vueInject(ANCHOR_CONTEXT_KEY);
      if (!context) {
        throw new Error('AnchorContext is not provided');
      }
      return context;
    },
  };
}
