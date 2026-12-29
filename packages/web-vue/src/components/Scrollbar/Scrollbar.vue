<template>
  <div
    :class="[
      'yc-scrollbar',
      outerClass,
      {
        'yc-scrollbar-both-track':
          type == 'track' && hasVerticalBar && hashorizontalBar,
        'yc-scrollbar-vertical-track': type == 'track' && hasVerticalBar,
        'yc-scrollbar-horizontal-track': type == 'track' && hashorizontalBar,
      },
    ]"
    :style="outerStyle"
  >
    <div
      :class="['yc-scrollbar-container', $attrs.class]"
      :style="<StyleValue>$attrs.style"
      ref="scrollRef"
      @scroll="handleScroll"
    >
      <div class="yc-scrollbar-content" ref="contentRef">
        <slot />
      </div>
    </div>
    <!-- 纵向滚动条 -->
    <scrollbar-track
      v-if="hasVerticalBar"
      direction="vertical"
      @drag="handleDrag"
      @resize="(val) => (trackWidth = val)"
    />
    <!-- 横向滚动条 -->
    <scrollbar-track
      v-if="hashorizontalBar"
      direction="horizontal"
      @drag="handleDrag"
      @resize="(val) => (trackHeight = val)"
    />
  </div>
</template>

<script lang="ts" setup>
import { toRefs, StyleValue } from 'vue';
import {
  ScrollbarProps,
  ScrollbarEmits,
  ScrollbarSlots,
  ScrollbarExpose,
} from './type';
import { useScrollbarContext } from './hooks';
import ScrollbarTrack from './ScrollbarTrack.vue';
defineOptions({
  name: 'Scrollbar',
  inheritAttrs: false,
});
defineSlots<ScrollbarSlots>();
const props = withDefaults(defineProps<ScrollbarProps>(), {
  type: 'embed',
  outerClass: '',
  outerStyle: () => {
    return {};
  },
  style: () => {
    return {};
  },
  thumbStyle: () => {
    return {};
  },
});
const emits = defineEmits<ScrollbarEmits>();
// 解构属性
const { type, thumbStyle } = toRefs(props);
// 容器和两条轨道共用尺寸测量结果及滑块位置。
const {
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
} = useScrollbarContext().provide(thumbStyle);
// 处理容器滚动
const handleScroll = (e: Event) => {
  const { scrollTop, scrollLeft } = e.target as HTMLDivElement;
  // 触发滚动
  emits('scroll', scrollLeft, scrollTop, e);
  //计算top
  const top =
    (scrollTop / (contentHeight.value - scrollHeight.value)) * movableTop.value;
  curTop.value = top <= movableTop.value ? top : movableTop.value;
  // 计算left
  const left =
    (scrollLeft / (contentWidth.value - scrollWidth.value)) * movableLeft.value;
  curLeft.value = left <= movableLeft.value ? left : movableLeft.value;
};
// 处理滑块拖动
const handleDrag = (isVertical: boolean, value: number) => {
  if (isVertical) {
    curTop.value = value;
    // 计算最大可位移的top
    const maxScrollbarMoveTop = contentHeight.value - scrollHeight.value;
    // 反向计算scrollTop
    const scrollTop = (curTop.value / movableTop.value) * maxScrollbarMoveTop;
    // 设置scrollTop
    scrollRef.value!.scrollTop =
      scrollTop >= maxScrollbarMoveTop ? maxScrollbarMoveTop : scrollTop;
  } else {
    curLeft.value = value;
    // 计算最大可位移的left
    const maxScrollbarMoveLeft = contentWidth.value - scrollWidth.value;
    // 反向计算scrollLeft
    const scrollLeft =
      (curLeft.value / movableLeft.value) * maxScrollbarMoveLeft;
    // 设置scrollLeft
    scrollRef.value!.scrollLeft =
      scrollLeft >= maxScrollbarMoveLeft ? maxScrollbarMoveLeft : scrollLeft;
  }
};
// 暴露方法
defineExpose<ScrollbarExpose>({
  scrollTo(options: ScrollOptions) {
    scrollRef.value?.scrollTo(options);
  },
  scrollLeft(left: number) {
    scrollRef.value?.scrollTo({
      left,
    });
  },
  scrollTop(top: number) {
    scrollRef.value?.scrollTo({
      top,
    });
  },
  getScrollRef() {
    return scrollRef.value as HTMLDivElement;
  },
});
</script>

<style lang="less">
@import './style/scrollbar.less';
</style>
