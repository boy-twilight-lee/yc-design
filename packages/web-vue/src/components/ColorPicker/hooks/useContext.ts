import {
  ref,
  toRefs,
  InjectionKey,
  provide as vueProvide,
  inject as vueInject,
} from 'vue';
import {
  ColorPickerProps as _ColorPickerProps,
  ColorPickerEmits,
} from '../type';
import { Required, RecordType } from '@shared/type';
import { parseColor, getGlobalConfig, useControlValue } from '@shared/utils';

type ColorPickerProps = Required<_ColorPickerProps>;

// 初始化颜色面板的色值和透明度。
const createColorPickerContext = (
  props: RecordType,
  emits: ColorPickerEmits
) => {
  const {
    modelValue,
    defaultValue,
    format,
    disabled,
    disabledAlpha,
    showHistory,
    showPreset,
    historyColors,
    presetColors,
    hideTrigger,
  } = toRefs(props as ColorPickerProps);
  // 获取全局配置
  const { size } = getGlobalConfig(props);
  // 透明度
  const alpha = ref<number>(100);
  // 控制值
  const computedColor = useControlValue<string>(
    modelValue,
    defaultValue.value,
    (val) => {
      emits('update:modelValue', val);
      emits('change', val);
    },
    (val) => {
      const color = parseColor(val);
      const a = color.getAlpha();
      if (a != alpha.value) {
        alpha.value = a * 100;
      }
      if (format.value == 'hex') {
        return a == 1 ? color.toHexString() : color.toHex8String();
      } else {
        return color.toRgbString();
      }
    }
  );
  // 基础颜色
  const baseColor = ref<string>(computedColor.value);
  // 控制弹层的显示状态。
  const popupVisible = ref<boolean>(false);

  return {
    emits,
    popupVisible,
    computedColor,
    baseColor,
    alpha,
    format,
    disabled,
    disabledAlpha,
    showHistory,
    showPreset,
    hideTrigger,
    presetColors,
    historyColors,
    size,
  };
};

// 共享颜色面板的色值和透明度。
export type ColorPickerContext = ReturnType<typeof createColorPickerContext>;
const COLOR_PICKER_CONTEXT_KEY: InjectionKey<ColorPickerContext> = Symbol(
  'color-picker-context'
);

// 由 ColorPicker 提供上下文，后代在缺少提供者时抛错。
export default function useColorPickerContext() {
  return {
    provide(
      ...args: Parameters<typeof createColorPickerContext>
    ): ColorPickerContext {
      const context = createColorPickerContext(...args);
      vueProvide(COLOR_PICKER_CONTEXT_KEY, context);
      return context;
    },
    inject(): ColorPickerContext {
      const context = vueInject(COLOR_PICKER_CONTEXT_KEY);
      if (!context) {
        throw new Error('ColorPickerContext is not provided');
      }
      return context;
    },
  };
}
