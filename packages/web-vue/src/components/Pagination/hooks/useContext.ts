import {
  ref,
  toRefs,
  computed,
  InjectionKey,
  provide as vueProvide,
  inject as vueInject,
} from 'vue';
import { PaginationProps as _PaginationProps, PaginationEmits } from '../type';
import { RecordType, Required } from '@shared/type';
import { useI18n, getGlobalConfig, useControlValue } from '@shared/utils';

type PaginationProps = Required<_PaginationProps>;

// 初始化分页条的页码和每页条数。
const createPaginationContext = (props: RecordType, emits: PaginationEmits) => {
  const {
    disabled,
    current,
    defaultCurrent,
    pageSize,
    defaultPageSize,
    pageSizeOptions,
    pageItemStyle,
    activePageItemStyle,
    baseSize,
    bufferSize,
    autoAdjust,
    total: _total,
  } = toRefs(props as PaginationProps);
  const { size } = getGlobalConfig(props);
  // 国际化
  const { t } = useI18n();
  // 自动调整时跟随外部总数，否则保留初始值。
  const total = useControlValue<number>(
    autoAdjust.value ? _total : ref(),
    autoAdjust.value ? 0 : _total.value
  );
  // 页数
  const pages = computed(() => {
    const value = Math.ceil(total.value / computedPageSize.value);
    return value <= 1 ? 1 : value;
  });
  // 按当前页和缓冲区生成页码与省略号。
  const pagesArray = computed(() => {
    if (pages.value < baseSize.value) {
      return new Array(pages.value).fill(undefined).map((_, i) => i + 1);
    }
    const result = [];
    // 计算左侧省略
    const showLeftMore = computedCurrent.value - bufferSize.value > 1;
    // 计算右侧省略
    const showRightMore =
      computedCurrent.value + bufferSize.value < pages.value;
    // 计算开始索引
    let start = 0;
    if (showLeftMore) {
      start = showRightMore
        ? computedCurrent.value - bufferSize.value
        : pages.value - 2 * bufferSize.value;
    } else {
      start = 2;
    }
    let end = 0;
    if (showRightMore) {
      end = showLeftMore
        ? computedCurrent.value + bufferSize.value
        : 1 + 2 * bufferSize.value;
    } else {
      end = pages.value - 1;
    }
    // 始终显示第一页
    result.push(1);
    // 添加左侧省略号
    if (showLeftMore) {
      result.push('more-left');
    }
    // 添加中间页码
    for (let i = start; i <= end; i++) {
      result.push(i);
    }
    // 添加右侧省略号
    if (showRightMore) {
      result.push('more-right');
    }
    // 始终显示最后一页
    result.push(pages.value);
    return result;
  });
  // 同步当前页并通知调用方。
  const computedCurrent = useControlValue<number>(
    current,
    defaultCurrent.value,
    (val) => {
      emits('update:current', val);
      emits('change', val);
    }
  );
  // 切换每页条数时回到第一页。
  const computedPageSize = useControlValue<number>(
    pageSize,
    defaultPageSize.value,
    (val) => {
      computedCurrent.value = 1;
      emits('update:pageSize', val);
      emits('page-size-change', val);
    }
  );
  const sizeOptions = computed(() => {
    return pageSizeOptions.value.map((item) => {
      return {
        label: `${item}${t('pagination.countPerPage')}`,
        value: item,
      };
    });
  });

  return {
    computedCurrent,
    computedPageSize,
    disabled,
    pageItemStyle,
    activePageItemStyle,
    pages,
    baseSize,
    bufferSize,
    total,
    size,
    pagesArray,
    sizeOptions,
    t,
  };
};

// 共享分页条的页码和每页条数。
export type PaginationContext = ReturnType<typeof createPaginationContext>;
const PAGINATION_CONTEXT_KEY: InjectionKey<PaginationContext> =
  Symbol('pagination-context');

// 由 Pagination 提供上下文，后代在缺少提供者时抛错。
export default function usePaginationContext() {
  return {
    provide(
      ...args: Parameters<typeof createPaginationContext>
    ): PaginationContext {
      const context = createPaginationContext(...args);
      vueProvide(PAGINATION_CONTEXT_KEY, context);
      return context;
    },
    inject(): PaginationContext {
      const context = vueInject(PAGINATION_CONTEXT_KEY);
      if (!context) {
        throw new Error('PaginationContext is not provided');
      }
      return context;
    },
  };
}
