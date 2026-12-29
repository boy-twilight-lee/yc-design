import {
  toRefs,
  InjectionKey,
  provide as vueProvide,
  inject as vueInject,
} from 'vue';
import { AvatarGroupProps as _AvatarGroupProps } from '../type';
import { RecordType, Required } from '@shared/type';

type AvatarGroupProps = Required<_AvatarGroupProps>;

// 初始化头像组的尺寸、形状和文字缩放。
const createAvatarContext = (props: RecordType) => {
  const { shape, size, autoFixFontSize } = toRefs(props as AvatarGroupProps);

  return {
    shape,
    size,
    autoFixFontSize,
  };
};

// 共享头像组的尺寸、形状和文字缩放。
export type AvatarContext = ReturnType<typeof createAvatarContext>;
export const AVATAR_CONTEXT_KEY: InjectionKey<AvatarContext> =
  Symbol('avatar-context');

// 由 AvatarGroup 提供上下文，后代在缺少提供者时抛错。
export default function useAvatarContext() {
  return {
    provide(...args: Parameters<typeof createAvatarContext>): AvatarContext {
      const context = createAvatarContext(...args);
      vueProvide(AVATAR_CONTEXT_KEY, context);
      return context;
    },
    inject(): AvatarContext {
      const context = vueInject(AVATAR_CONTEXT_KEY);
      if (!context) {
        throw new Error('AvatarContext is not provided');
      }
      return context;
    },
  };
}
