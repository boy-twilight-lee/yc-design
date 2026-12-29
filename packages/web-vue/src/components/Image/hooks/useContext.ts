import {
  useSlots,
  computed,
  toRefs,
  InjectionKey,
  provide as vueProvide,
  inject as vueInject,
} from 'vue';
import {
  ImagePreviewGroupProps as _ImagePreviewGroupProps,
  ImagePreviewGroupEmits,
} from '../type';
import { RecordType, Required } from '@shared/type';
import { findComponentsFromVnodes, useControlValue } from '@shared/utils';

type ImagePreviewGroupProps = Required<_ImagePreviewGroupProps>;

// 初始化图片预览组的地址列表和当前图片。
const createImageContext = (
  props: RecordType,
  emits: ImagePreviewGroupEmits
) => {
  const {
    srcList: _srcList,
    current,
    defaultCurrent,
    visible,
    defaultVisible,
  } = toRefs(props as ImagePreviewGroupProps);
  // 插槽
  const slots = useSlots();
  // 优先采用指定列表，否则从插槽收集预览地址。
  const srcList = computed<string[]>(() => {
    if (_srcList.value.length) return _srcList.value;
    if (!slots.default) return [];
    const images = findComponentsFromVnodes(slots.default(), 'Image');
    return images.map((image) => image?.props?.src) as string[];
  });
  // 当前的链接
  const computedCurrent = useControlValue<number>(
    current,
    defaultCurrent.value,
    (val) => {
      emits('update:current', val);
      emits('change', val);
    }
  );
  // 控制弹层的显示状态。
  const computedVisible = useControlValue<boolean>(
    visible,
    defaultVisible.value,
    (val) => {
      emits('update:visible', val);
      emits('visible-change', val);
    }
  );
  // 当前预览图片的地址。
  const src = computed(() => srcList.value[computedCurrent.value]);
  // 处理点击
  const handleClick = (src: string) => {
    const index = srcList.value.findIndex((item) => item == src);
    computedCurrent.value = index;
    computedVisible.value = true;
  };

  return {
    handleClick,
    src,
    srcList,
    computedCurrent,
    computedVisible,
  };
};

// 共享图片预览组的地址列表和当前图片。
export type ImageContext = ReturnType<typeof createImageContext>;
export const IMAGE_CONTEXT_KEY: InjectionKey<ImageContext> =
  Symbol('image-context');

// 由 ImagePreviewGroup 提供上下文，后代在缺少提供者时抛错。
export default function useImageContext() {
  return {
    provide(...args: Parameters<typeof createImageContext>): ImageContext {
      const context = createImageContext(...args);
      vueProvide(IMAGE_CONTEXT_KEY, context);
      return context;
    },
    inject(): ImageContext {
      const context = vueInject(IMAGE_CONTEXT_KEY);
      if (!context) {
        throw new Error('ImageContext is not provided');
      }
      return context;
    },
  };
}
