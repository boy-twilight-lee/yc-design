import {
  toRefs,
  InjectionKey,
  provide as vueProvide,
  inject as vueInject,
} from 'vue';
import { DoptionValue, DropdownEmits } from '../type';
import { RecordType } from '@shared/type';
import { useControlValue } from '@shared/utils';

// 初始化下拉菜单的显隐和选择动作。
const createDropdownContext = (props: RecordType, emits: DropdownEmits) => {
  const { popupVisible, defaultPopupVisible, hideOnSelect } = toRefs(props);
  // 受控的visible
  const computedVisible = useControlValue<boolean>(
    popupVisible,
    defaultPopupVisible.value,
    (val) => {
      emits('update:popupVisible', val);
      emits('popup-visible-change', val);
    }
  );

  return {
    select: (value: DoptionValue, ev: MouseEvent) => {
      emits('select', value, ev);
      if (!hideOnSelect.value) return;
      computedVisible.value = false;
    },
    computedVisible,
  };
};

// 共享下拉菜单的显隐和选择动作。
export type DropdownContext = ReturnType<typeof createDropdownContext>;
const DROPDOWN_CONTEXT_KEY: InjectionKey<DropdownContext> =
  Symbol('dropdown-context');

// 由 Dropdown 提供上下文，后代在缺少提供者时抛错。
export default function useDropdownContext() {
  return {
    provide(
      ...args: Parameters<typeof createDropdownContext>
    ): DropdownContext {
      const context = createDropdownContext(...args);
      vueProvide(DROPDOWN_CONTEXT_KEY, context);
      return context;
    },
    inject(): DropdownContext {
      const context = vueInject(DROPDOWN_CONTEXT_KEY);
      if (!context) {
        throw new Error('DropdownContext is not provided');
      }
      return context;
    },
  };
}
