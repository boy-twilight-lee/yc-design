import {
  ref,
  toRefs,
  Ref,
  computed,
  onBeforeUnmount,
  reactive,
  watchEffect,
  InjectionKey,
  provide as vueProvide,
  inject as vueInject,
} from 'vue';
import { GridRowGutter } from '../type';
import { RecordType, BreakpointName, ResponsiveValue } from '@shared/type';
import { isArray, nanoid, getBreakpointValue } from '@shared/utils';

export type SpanMap = Map<
  string,
  {
    id: string;
    span: number;
    suffix: boolean;
  }
>;
export type GutterValue = GridRowGutter | [GridRowGutter, GridRowGutter];

// 初始化栅格布局的断点、间距和占位信息。
const createGridContext = (props: RecordType) => {
  const {
    gutter: _gutter = ref<GutterValue>(0),
    cols: _cols = ref(24),
    rowGap: _rowGap = ref(0),
    colGap: _colGap = ref(0),
    collapsed = ref(false),
    collapsedRows = ref(1),
    div = ref(false),
  } = toRefs(props);
  // 收集总的spans数量
  const spanMap = reactive<SpanMap>(new Map());
  // 当前布局断点，首次测量前使用最大宽度档位。
  const breakpoint = ref<BreakpointName>('xxl');
  // 按断点确定网格列数。
  const cols = computed(() => {
    return getBreakpointValue(breakpoint.value, _cols.value, 24) as number;
  });
  // 当前断点下的行间距。
  const rowGap = computed(() => {
    return getBreakpointValue(breakpoint.value, _rowGap.value);
  });
  // 当前断点下的列间距。
  const colGap = computed(() => {
    return getBreakpointValue(breakpoint.value, _colGap.value, 0) as number;
  });
  // gutter[x,y]
  const gutter = computed(() => {
    const result = isArray(_gutter.value)
      ? _gutter.value.map((v) =>
          getBreakpointValue(breakpoint.value, v as ResponsiveValue, 0)
        )
      : [getBreakpointValue(breakpoint.value, _gutter.value, 0), 0];
    return result as number[];
  });
  // 收集占据的格子数量
  const collectSpan = (span: Ref<number>, suffix: Ref<boolean>) => {
    const id = nanoid();
    // 栅格占位变化时更新当前子项。
    watchEffect(() => {
      spanMap.set(id, {
        id,
        suffix: suffix.value,
        span: span.value,
      });
    });
    // 子项卸载时释放其占位。
    onBeforeUnmount(() => {
      spanMap.delete(id);
    });
    return {
      id,
    };
  };

  return {
    breakpoint,
    gutter,
    div,
    spanMap,
    collectSpan,
    cols,
    colGap,
    collapsed,
    collapsedRows,
    rowGap,
  };
};

// 共享栅格布局的断点、间距和占位信息。
export type GridContext = ReturnType<typeof createGridContext>;
const GRID_CONTEXT_KEY: InjectionKey<GridContext> = Symbol('grid-context');

// 由 Grid 或 Row 提供上下文，后代在缺少提供者时抛错。
export default function useGridContext() {
  return {
    provide(...args: Parameters<typeof createGridContext>): GridContext {
      const context = createGridContext(...args);
      vueProvide(GRID_CONTEXT_KEY, context);
      return context;
    },
    inject(): GridContext {
      const context = vueInject(GRID_CONTEXT_KEY);
      if (!context) {
        throw new Error('GridContext is not provided');
      }
      return context;
    },
  };
}
