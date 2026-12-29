import {
  toRefs,
  computed,
  useSlots,
  InjectionKey,
  provide as vueProvide,
  inject as vueInject,
  h,
} from 'vue';
import { TimelineProps as _TimelineProps } from '../type';
import { Required, RecordType } from '@shared/type';
import { findComponentsFromVnodes } from '@shared/utils';
import TimelineItem from '../TimelineItem.vue';
import TimelineItemPending from '../TimelineItemPending.vue';

type TimelineProps = Required<_TimelineProps>;

// 初始化时间轴的节点和排列方式。
const createTimelineContext = (props: RecordType) => {
  const {
    direction,
    labelPosition,
    reverse,
    pending,
    mode: _mode,
  } = toRefs(props as TimelineProps);
  const slots = useSlots();
  // 动态计算mode
  const mode = computed(() => {
    if (direction.value == 'vertical') {
      return ['left', 'right', 'alternate'].includes(_mode.value)
        ? _mode.value
        : 'left';
    } else {
      return ['top', 'bottom', 'alternate'].includes(_mode.value)
        ? _mode.value
        : 'bottom';
    }
  });
  // 等待状态下追加的时间轴节点。
  const pendingNodes = computed(() => {
    return h(TimelineItemPending, { pending: pending.value }, slots);
  });
  // 按插槽顺序收集时间轴节点。
  const timelineItems = computed(() => {
    const nodes = findComponentsFromVnodes(
      slots.default?.() || [],
      TimelineItem.name
    );
    return pending.value ? [...nodes, pendingNodes.value] : nodes;
  });

  return {
    direction,
    mode,
    labelPosition,
    reverse,
    timelineItems,
  };
};

// 共享时间轴的节点和排列方式。
export type TimelineContext = ReturnType<typeof createTimelineContext>;
const TIMELINE_CONTEXT_KEY: InjectionKey<TimelineContext> =
  Symbol('timeline-context');

// 由 Timeline 提供上下文，后代在缺少提供者时抛错。
export default function useTimelineContext() {
  return {
    provide(
      ...args: Parameters<typeof createTimelineContext>
    ): TimelineContext {
      const context = createTimelineContext(...args);
      vueProvide(TIMELINE_CONTEXT_KEY, context);
      return context;
    },
    inject(): TimelineContext {
      const context = vueInject(TIMELINE_CONTEXT_KEY);
      if (!context) {
        throw new Error('TimelineContext is not provided');
      }
      return context;
    },
  };
}
