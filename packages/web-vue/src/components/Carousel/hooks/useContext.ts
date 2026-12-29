import {
  ref,
  toRefs,
  computed,
  useSlots,
  InjectionKey,
  provide as vueProvide,
  inject as vueInject,
} from 'vue';
import { CarouselProps as _CarouselProps, CarouselEmits } from '../type';
import { RecordType, Required } from '@shared/type';
import {
  sleep,
  useControlValue,
  findComponentsFromVnodes,
} from '@shared/utils';
import CarouselItem from '../CarouselItem.vue';

type CarouselProps = Required<_CarouselProps>;
type MoveType = 'positive' | 'negative';

// 初始化轮播项、当前页和切换动作。
const createCarouselContext = (props: RecordType, emits: CarouselEmits) => {
  const {
    current,
    defaultCurrent,
    transitionTimingFunction,
    animationName,
    moveSpeed,
    showArrow,
    arrowClass,
    autoPlay,
    direction: _direction,
  } = toRefs(props as CarouselProps);
  // 插槽对象
  const slots = useSlots();
  // 插槽元素
  const carouselItems = computed(() => {
    return findComponentsFromVnodes(
      slots.default?.() || [],
      CarouselItem.name as string
    );
  });
  const direction = computed(() => {
    return animationName.value == 'card' ? 'vertical' : _direction.value;
  });
  // 总共的轮播图数量
  const length = computed(() => {
    return carouselItems.value.length;
  });
  // 受控值
  const computedCurrent = useControlValue<number>(
    current,
    defaultCurrent.value,
    (val) => {
      emits('update:current', val);
    }
  );
  // 移动方向
  const moveType = ref<MoveType>('positive');
  // 保留切换前的轮播项序号。
  const preIndex = ref<number>(computedCurrent.value);
  // 动画计时器
  let flag: boolean = false;
  // 获取合法的index
  const getValidIndex = (val: number) => {
    if (!val) {
      return length.value - 1;
    }
    return val > length.value ? val % length.value : val;
  };
  // 滚动
  const slideTo = async (targetIndex: number) => {
    if (flag || targetIndex == computedCurrent.value) {
      return;
    }
    moveType.value =
      targetIndex > computedCurrent.value ? 'positive' : 'negative';
    preIndex.value = computedCurrent.value;
    computedCurrent.value = getValidIndex(targetIndex);
    emits('change', computedCurrent.value, preIndex.value, true);
    flag = true;
    await sleep(moveSpeed.value);
    flag = false;
  };

  return {
    length,
    computedCurrent,
    transitionTimingFunction,
    animationName,
    moveSpeed,
    direction,
    showArrow,
    arrowClass,
    moveType,
    preIndex,
    getValidIndex,
    carouselItems,
    autoPlay,
    slideTo,
  };
};

// 共享轮播项、当前页和切换动作。
export type CarouselContext = ReturnType<typeof createCarouselContext>;
const CAROUSEL_CONTEXT_KEY: InjectionKey<CarouselContext> =
  Symbol('carousel-context');

// 由 Carousel 提供上下文，后代在缺少提供者时抛错。
export default function useCarouselContext() {
  return {
    provide(
      ...args: Parameters<typeof createCarouselContext>
    ): CarouselContext {
      const context = createCarouselContext(...args);
      vueProvide(CAROUSEL_CONTEXT_KEY, context);
      return context;
    },
    inject(): CarouselContext {
      const context = vueInject(CAROUSEL_CONTEXT_KEY);
      if (!context) {
        throw new Error('CarouselContext is not provided');
      }
      return context;
    },
  };
}
