import {
  useSlots,
  InjectionKey,
  provide as vueProvide,
  inject as vueInject,
} from 'vue';

// 初始化卡片内容与操作区的插槽。
const createCardContext = () => {
  const slots = useSlots();

  return {
    slots,
  };
};

// 共享卡片内容与操作区的插槽。
export type CardContext = ReturnType<typeof createCardContext>;
const CARD_CONTEXT_KEY: InjectionKey<CardContext> = Symbol('card-context');

// 由 Card 提供上下文，后代在缺少提供者时抛错。
export default function useCardContext() {
  return {
    provide(): CardContext {
      const context = createCardContext();
      vueProvide(CARD_CONTEXT_KEY, context);
      return context;
    },
    inject(): CardContext {
      const context = vueInject(CARD_CONTEXT_KEY);
      if (!context) {
        throw new Error('CardContext is not provided');
      }
      return context;
    },
  };
}
