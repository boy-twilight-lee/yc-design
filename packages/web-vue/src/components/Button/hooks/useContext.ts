import {
  toRefs,
  InjectionKey,
  provide as vueProvide,
  inject as vueInject,
} from 'vue';
import { ButtonGroupProps as _ButtonGroupProps } from '../type';
import { Required, RecordType } from '@shared/type';
import { getGlobalConfig } from '@shared/utils';

type ButtonGroupProps = Required<_ButtonGroupProps>;

// 初始化按钮组的外观和禁用状态。
const createButtonContext = (props: RecordType) => {
  const { type, status, shape, disabled } = toRefs(props as ButtonGroupProps);
  const { size } = getGlobalConfig(props);

  return {
    type,
    status,
    size,
    shape,
    disabled,
  };
};

// 共享按钮组的外观和禁用状态。
export type ButtonContext = ReturnType<typeof createButtonContext>;
export const BUTTON_CONTEXT_KEY: InjectionKey<ButtonContext> =
  Symbol('button-context');

// 由 ButtonGroup 提供上下文，后代在缺少提供者时抛错。
export default function useButtonContext() {
  return {
    provide(...args: Parameters<typeof createButtonContext>): ButtonContext {
      const context = createButtonContext(...args);
      vueProvide(BUTTON_CONTEXT_KEY, context);
      return context;
    },
    inject(): ButtonContext {
      const context = vueInject(BUTTON_CONTEXT_KEY);
      if (!context) {
        throw new Error('ButtonContext is not provided');
      }
      return context;
    },
  };
}
