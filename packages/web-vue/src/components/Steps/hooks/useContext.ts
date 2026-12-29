import {
  computed,
  ref,
  Ref,
  toRefs,
  reactive,
  onBeforeUnmount,
  InjectionKey,
  provide as vueProvide,
  inject as vueInject,
} from 'vue';
import {
  StepsProps as _StepsProps,
  StepsEmits,
  StepStatus,
  StepProps,
} from '../type';
import { Required, RecordType } from '@shared/type';
import { isUndefined, useControlValue, nanoid } from '@shared/utils';

type StepsProps = Required<_StepsProps>;

// 初始化步骤条的进度和各步骤状态。
const createStepsContext = (props: RecordType, emits: StepsEmits) => {
  const {
    status,
    current,
    defaultCurrent,
    lineLess,
    labelPlacement: _labelPlacement,
    direction: _direction,
    small,
    type,
    changeable,
  } = toRefs(props as StepsProps);
  // 同步步骤条当前所在的序号。
  const computedCurrent = useControlValue<number>(
    current,
    defaultCurrent.value,
    (val) => {
      emits('update:current', val);
    }
  );
  // 只有普通步骤条和点状步骤条允许切换方向。
  const direction = computed(() => {
    if (['default', 'dot'].includes(type.value)) {
      return _direction.value;
    } else {
      return 'horizontal';
    }
  });
  // 根据步骤类型和排列方向确定标签位置。
  const labelPlacement = computed(() => {
    if (type.value == 'default' && direction.value == 'horizontal') {
      return _labelPlacement.value;
    } else if (type.value == 'dot') {
      return direction.value == 'vertical' ? 'horizontal' : 'vertical';
    } else {
      return 'horizontal';
    }
  });
  // 按挂载顺序记录步骤，序号从 1 开始。
  const stepMap = reactive<Map<string, string>>(new Map());
  // 按步骤顺序保存状态，供前一项读取连接线状态。
  const statusArr = ref<Ref<StepStatus>[]>([]);
  // 注册步骤并按当前顺序计算自身及下一步的状态。
  const collectStep = (props: StepProps) => {
    const id = nanoid();
    stepMap.set(id, id);
    // 当前的step
    const curStep = computed(() => {
      return [...stepMap.values()].findIndex((item) => item == id) + 1;
    });
    // 显式状态优先，否则根据当前进度判定。
    const itemStatus = computed<StepStatus>(() => {
      if (!isUndefined(props.status)) {
        return props.status;
      }
      if (curStep.value < computedCurrent.value) {
        return 'finish';
      } else if (curStep.value == computedCurrent.value) {
        return status.value ?? 'process';
      } else {
        return 'wait';
      }
    });
    // 获取下一个status
    const nextStatus = computed(() => statusArr.value[curStep.value]?.value);
    // 收集
    statusArr.value[curStep.value - 1] = itemStatus;
    // 卸载时先根据原序号移除状态，再删除步骤。
    onBeforeUnmount(() => {
      statusArr.value.splice(curStep.value - 1, 1);
      stepMap.delete(id);
    });
    return {
      curStep,
      status: itemStatus,
      nextStatus,
    };
  };

  return {
    stepMap,
    computedCurrent,
    lineLess,
    direction,
    status,
    statusArr,
    small,
    type,
    changeable,
    labelPlacement,
    emits,
    collectStep,
  };
};

// 共享步骤条的进度和各步骤状态。
export type StepsContext = ReturnType<typeof createStepsContext>;
const STEPS_CONTEXT_KEY: InjectionKey<StepsContext> = Symbol('steps-context');

// 由 Steps 提供上下文，后代在缺少提供者时抛错。
export default function useStepsContext() {
  return {
    provide(...args: Parameters<typeof createStepsContext>): StepsContext {
      const context = createStepsContext(...args);
      vueProvide(STEPS_CONTEXT_KEY, context);
      return context;
    },
    inject(): StepsContext {
      const context = vueInject(STEPS_CONTEXT_KEY);
      if (!context) {
        throw new Error('StepsContext is not provided');
      }
      return context;
    },
  };
}
