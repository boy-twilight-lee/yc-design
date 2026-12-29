import {
  computed,
  ref,
  Ref,
  CSSProperties,
  InjectionKey,
  provide as vueProvide,
  inject as vueInject,
} from 'vue';
import {
  isHorizontallyScrollable,
  isVerticallyScrollable,
  useElementSize,
  useResizeObserver,
} from '@shared/utils';

// 在滚动容器内统一测量内容和轨道，供滚动与拖动双向换算。
const createScrollbarContext = (thumbStyle: Ref<CSSProperties>) => {
  // 两个轨道共享拖动状态，避免同时响应指针移动。
  const isDragging = ref(false);
  // 跟踪内容区域的实际尺寸。
  const contentRef = ref<HTMLElement>();
  // 滚动视口，供轨道测量和滚动控制使用。
  const scrollRef = ref<HTMLDivElement>();
  // 获取内容的高度
  const contentWidth = ref(0);
  const contentHeight = ref(0);
  useResizeObserver(contentRef, () => {
    const { offsetWidth, offsetHeight } = contentRef.value as HTMLDivElement;
    contentWidth.value = offsetWidth;
    contentHeight.value = offsetHeight;
  });
  // 轨道的信息
  const trackWidth = ref<number>(0);
  const trackHeight = ref<number>(0);
  // 获取滚动的高度
  const { width: scrollWidth, height: scrollHeight } = useElementSize(
    scrollRef,
    undefined,
    {
      box: 'border-box',
    }
  );
  // 计算top
  const curTop = ref<number>(0);
  //计算left
  const curLeft = ref<number>(0);
  // 是否有纵向滚动条
  const hasVerticalBar = computed(() => {
    if (!scrollRef.value) return false;
    return (
      contentHeight.value > scrollHeight.value &&
      isVerticallyScrollable(scrollRef.value)
    );
  });
  // 内容宽度超过视口且允许横向滚动时显示横向轨道。
  const hashorizontalBar = computed(() => {
    if (!scrollRef.value) return false;
    return (
      contentWidth.value > scrollWidth.value &&
      isHorizontallyScrollable(scrollRef.value)
    );
  });
  // 计算滚动条高度
  const thumbHeight = computed(() => {
    if (!hasVerticalBar.value) return 0;
    const height = +(
      (scrollHeight.value * scrollHeight.value) /
      contentHeight.value
    ).toFixed(0);
    return height <= 20 ? 20 : height;
  });
  // 计算滚动条宽度
  const thumbWidth = computed(() => {
    if (!hashorizontalBar.value) return 0;
    const width = +(
      (scrollWidth.value * scrollWidth.value) /
      contentWidth.value
    ).toFixed(0);
    return width <= 20 ? 20 : width;
  });
  // 可移动的top
  const movableTop = computed(() => {
    // 横向track的宽度
    const track = hashorizontalBar.value ? trackHeight.value : 0;
    return scrollHeight.value - thumbHeight.value - track;
  });
  // 可移动的left
  const movableLeft = computed(() => {
    // 纵向track的宽度
    const track = hasVerticalBar.value ? trackWidth.value : 0;
    return scrollWidth.value - thumbWidth.value - track;
  });

  return {
    contentRef,
    scrollRef,
    contentWidth,
    contentHeight,
    scrollWidth,
    scrollHeight,
    trackWidth,
    trackHeight,
    hasVerticalBar,
    hashorizontalBar,
    curLeft,
    curTop,
    movableLeft,
    movableTop,
    thumbHeight,
    thumbWidth,
    thumbStyle,
    isDragging,
  };
};

// 共享滚动容器与滑块的尺寸和位置。
export type ScrollbarContext = ReturnType<typeof createScrollbarContext>;
const SCROLLBAR_CONTEXT_KEY: InjectionKey<ScrollbarContext> =
  Symbol('scrollbar-context');

// 由 Scrollbar 提供上下文，后代在缺少提供者时抛错。
export default function useScrollbarContext() {
  return {
    provide(
      ...args: Parameters<typeof createScrollbarContext>
    ): ScrollbarContext {
      const context = createScrollbarContext(...args);
      vueProvide(SCROLLBAR_CONTEXT_KEY, context);
      return context;
    },
    inject(): ScrollbarContext {
      const context = vueInject(SCROLLBAR_CONTEXT_KEY);
      if (!context) {
        throw new Error('ScrollbarContext is not provided');
      }
      return context;
    },
  };
}
