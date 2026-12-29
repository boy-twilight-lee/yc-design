import {
  ref,
  watch,
  Ref,
  InjectionKey,
  provide as vueProvide,
  inject as vueInject,
  nextTick,
  getCurrentInstance,
  ComponentInternalInstance,
} from 'vue';
import { TriggerType, TriggerProps as _TriggerProps } from '../type';
import { Required } from '@shared/type';
import { unrefElement, nanoid, isString } from '@shared/utils';

// 触发器应用默认值后的交互配置。
export type TriggerProps = Required<_TriggerProps>;

// 为同一组嵌套弹层共享悬停层级和开关计时器。
const createTriggerContext = () => {
  // 悬停层级变浅时关闭更深层的子弹层。
  const curDepth = ref(0);
  // 同组弹层按深度记录标识，用于判断指针是否仍在组内。
  const groupIds = ref<string[]>([]);
  const timeout = ref<NodeJS.Timeout>();
  const hoverTimeout = ref<NodeJS.Timeout>();
  // 跨过插槽和中间组件定位最近的上级触发器。
  const depths = new WeakMap<ComponentInternalInstance, number>();

  // 每个弹层在自己的 setup 中注册事件和监听，随该层卸载自动停止。
  const registerTrigger = (params: {
    trigger: TriggerType | TriggerType[];
    mouseEnterDelay: Ref<number>;
    computedVisible: Ref<boolean>;
    popupRef: Ref<HTMLDivElement | undefined>;
  }) => {
    const { trigger, popupRef, computedVisible, mouseEnterDelay } = params;
    const instance = getCurrentInstance();
    if (!instance) throw new Error('Trigger must be registered during setup');
    let ancestor = instance.parent;
    while (ancestor && !depths.has(ancestor)) {
      ancestor = ancestor.parent;
    }
    const depth = ancestor ? (depths.get(ancestor) ?? -1) + 1 : 0;
    depths.set(instance, depth);
    // 为当前层的弹出内容分配分组标识。
    const groupId = nanoid(32);
    groupIds.value[depth] = groupId;
    // 是否是合法的trigger
    const isValidTrigger = (value: TriggerType) => {
      const triggerArray = isString(trigger) ? [trigger] : trigger;
      return triggerArray.includes(value);
    };
    // 判断是否在一个嵌套组内
    const isSameGroup = (el: HTMLElement) => {
      const dataId = el.getAttribute('data-group-id') as string;
      const dataDepth = el.getAttribute('data-group-depth') as string;
      const isGroup = !!dataId && groupIds.value.includes(groupId);
      if (isGroup || el.tagName == 'BODY') {
        return {
          isGroup,
          groupId: dataId,
          depth: isGroup ? Number.parseInt(dataDepth) : -1,
        };
      } else {
        return isSameGroup(el.parentElement as HTMLElement);
      }
    };
    // 处理mouseenter 设置depth
    const mouseEnterHandler = () => {
      // 处理trigger嵌套,以及多重触发的问题
      if (hoverTimeout.value) {
        clearTimeout(hoverTimeout.value);
      }
      hoverTimeout.value = setTimeout(() => {
        curDepth.value = depth;
      }, mouseEnterDelay.value);
    };
    // 处理mouse离开
    const mosueLeaveHandler = (e: MouseEvent) => {
      if (groupIds.value.length <= 1) {
        return false;
      }
      const { isGroup } = isSameGroup(e.relatedTarget as HTMLDivElement);
      if (isGroup) {
        computedVisible.value = false;
      } else {
        curDepth.value = -1;
      }
      return true;
    };
    // 处理clickoutside关闭
    const clickOutsideHandler = (e: Event) => {
      if (groupIds.value.length <= 1) {
        return false;
      }
      const { isGroup, depth: _depth } = isSameGroup(
        (e.target ?? e) as HTMLElement
      );
      computedVisible.value = isGroup ? depth <= _depth : computedVisible.value;
      return isGroup;
    };
    // 检测层级的改变自动关闭
    watch(
      () => curDepth.value,
      (v) => {
        if (depth <= v || !isValidTrigger('hover')) {
          return;
        }
        computedVisible.value = false;
      }
    );
    // 检测visible设置depth和groupId
    watch(
      () => computedVisible.value,
      async (val) => {
        if (!val) return;
        await nextTick();
        const popupDom = unrefElement(popupRef)!;
        popupDom?.setAttribute('data-group-id', groupId);
        popupDom?.setAttribute('data-group-depth', `${depth}`);
      },
      {
        immediate: true,
      }
    );
    return {
      timeout,
      mouseEnterHandler,
      clickOutsideHandler,
      mosueLeaveHandler,
    };
  };
  return { registerTrigger };
};

// 共享嵌套弹层的层级和悬停计时。
export type TriggerContext = ReturnType<typeof createTriggerContext>;
export const TRIGGER_CONTEXT_KEY: InjectionKey<TriggerContext> =
  Symbol('trigger-context');

// 由 Trigger 提供上下文，后代在缺少提供者时抛错。
export default function useTriggerContext() {
  return {
    provide(): TriggerContext {
      const context = createTriggerContext();
      vueProvide(TRIGGER_CONTEXT_KEY, context);
      return context;
    },
    inject(): TriggerContext {
      const context = vueInject(TRIGGER_CONTEXT_KEY);
      if (!context) {
        throw new Error('TriggerContext is not provided');
      }
      return context;
    },
  };
}
