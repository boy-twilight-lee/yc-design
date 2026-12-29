import {
  computed,
  ref,
  onBeforeUnmount,
  InjectionKey,
  provide as vueProvide,
  inject as vueInject,
} from 'vue';

// 同一评论树按挂载节点数决定头像尺寸。
const createCommentContext = () => {
  // 根评论占一个位置，回复挂载时再计入。
  const count = ref(1);
  const hasChildren = computed(() => count.value > 1);
  // 将回复的计数与其组件生命周期绑定。
  const registerReply = () => {
    count.value++;
    // 回复卸载时同步更新整棵评论树的头像尺寸。
    onBeforeUnmount(() => {
      count.value--;
    });
  };
  return { hasChildren, registerReply };
};

// 共享同一评论树的节点计数。
export type CommentContext = ReturnType<typeof createCommentContext>;
export const COMMENT_CONTEXT_KEY: InjectionKey<CommentContext> =
  Symbol('comment-context');

// 由 Comment 提供上下文，后代在缺少提供者时抛错。
export default function useCommentContext() {
  return {
    provide(): CommentContext {
      const context = createCommentContext();
      vueProvide(COMMENT_CONTEXT_KEY, context);
      return context;
    },
    inject(): CommentContext {
      const context = vueInject(COMMENT_CONTEXT_KEY);
      if (!context) {
        throw new Error('CommentContext is not provided');
      }
      return context;
    },
  };
}
