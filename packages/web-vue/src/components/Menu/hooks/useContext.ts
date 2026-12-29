import {
  ref,
  Ref,
  InjectionKey,
  provide as vueProvide,
  inject as vueInject,
  toRefs,
  VNode,
  computed,
  useSlots,
  isVNode,
} from 'vue';
import { MenuProps as _MenuProps, MenuEmits } from '../type';
import { RecordType, Required, PopupMaxHeight } from '@shared/type';
import {
  hasProvider,
  isObject,
  isFunction,
  isNumber,
  isUndefined,
  isBoolean,
  valueToPx,
  nanoid,
  useControlValue,
} from '@shared/utils';
import useCalcMaxMenuItem from './useCalcMaxMenuItems';
import { useSiderContext, LAYOUT_CONTEXT_KEY } from '@/components/Layout';

// 按组件声明的名称识别插槽节点，避免菜单上下文反向加载下拉菜单。
const SUB_MENU_NAME = 'SubMenu';
const MENU_NODE_NAMES = [SUB_MENU_NAME, 'MenuItem'];
// 菜单节点保留父级关系和标签渲染函数，供折叠菜单复用。
export type MenuTreeNode = {
  id: string;
  type: 'submenu' | 'menuitem';
  path: string;
  parentId: string | null;
  level: number;
  label: () => string | VNode | VNode[];
  children?: MenuTreeNode[];
};
type MenuProps = Required<_MenuProps>;
// 扁平化nodetree
export function flattenMenuTree(vnodes: VNode[], componentName: string[]) {
  const result: MenuTreeNode[] = [];
  const traverse = (
    nodes: RecordType | RecordType[],
    parentId: string | null = null,
    depth: number = 0
  ) => {
    if (!nodes) return;
    const nodeList = Array.isArray(nodes) ? nodes : [nodes];
    for (const node of nodeList) {
      if (!isVNode(node)) continue;
      const id = nanoid(8);
      const name = (node.type as RecordType)?.name;
      const isSubMenu = name === SUB_MENU_NAME;
      const props = node.props as RecordType;
      const children = node.children as RecordType;
      const subTree = node.component?.subTree;
      const childParentId = isSubMenu ? id : parentId;
      const childDepth = isSubMenu ? depth + 1 : depth;
      if (componentName.includes(name)) {
        result.push({
          id,
          type: isSubMenu ? 'submenu' : 'menuitem',
          label: () => {
            if (isSubMenu) {
              return children.title?.() || props.title;
            } else {
              return children.default?.();
            }
          },
          path: props.path,
          parentId,
          level: depth,
        });
      }
      // 处理subtree的情况
      if (subTree) {
        traverse(subTree);
      } else if (Array.isArray(children)) {
        traverse(children, childParentId, childDepth);
      } else if (isObject(children)) {
        for (const key of Object.keys(children)) {
          if (!isFunction(children[key])) continue;
          traverse(children[key]?.() || [], childParentId, childDepth);
        }
      }
    }
  };
  traverse(vnodes);
  return result;
}
// 构建menuTree
export function buildMenuTree(flatData: MenuTreeNode[]): MenuTreeNode[] {
  const nodeMap = new Map<string, MenuTreeNode>();
  const tree: MenuTreeNode[] = [];
  flatData.forEach((node) => {
    nodeMap.set(node.id, { ...node, children: [] });
  });
  nodeMap.forEach((node) => {
    if (node.parentId === null) {
      tree.push(node);
    } else {
      const parent = nodeMap.get(node.parentId);
      if (parent) {
        parent.children!.push(node);
      }
    }
  });
  return tree;
}
// 菜单是否激活
export function isMenuItemActive(
  menuTree: MenuTreeNode[],
  currentPath: string,
  activePath: string
): boolean {
  if (currentPath === activePath) {
    return true;
  }
  const findNode = (
    nodes: MenuTreeNode[],
    path: string
  ): MenuTreeNode | null => {
    for (const node of nodes) {
      if (node.path === path) return node;
      if (node.children && node.children.length > 0) {
        const found = findNode(node.children, path);
        if (found) return found;
      }
    }
    return null;
  };
  const currentNode = findNode(menuTree, currentPath);
  if (!currentNode) return false;
  const checkSubtree = (node: MenuTreeNode, targetPath: string): boolean => {
    if (node.path === targetPath) return true;
    if (node.children) {
      return node.children.some((child: MenuTreeNode) =>
        checkSubtree(child, targetPath)
      );
    }
    return false;
  };
  return checkSubtree(currentNode, activePath);
}
// 获取popupmaxHeight
export const getPopupMaxHeight = (popupMaxHeight: PopupMaxHeight) => {
  if (
    isUndefined(popupMaxHeight) ||
    (isBoolean(popupMaxHeight) && popupMaxHeight)
  ) {
    return 167;
  }
  if (isNumber(popupMaxHeight)) {
    return popupMaxHeight;
  }
};

// 初始化菜单树的选择、展开和布局。
const createMenuContext = (
  props: RecordType,
  emits: MenuEmits,
  menuRef: Ref<HTMLDivElement | undefined>
) => {
  // 解构属性
  const {
    selectedKeys,
    defaultSelectedKeys,
    openKeys,
    defaultOpenKeys,
    levelIndent,
    collapsed,
    defaultCollapsed,
    breakpoint,
    accordion,
    autoOpen,
    triggerProps,
    tooltipProps,
    autoOpenSelected,
    mode,
    autoScrollIntoView,
    scrollConfig,
    collapsedWidth,
    theme: _theme,
    popupMaxHeight: _popupMaxHeight,
  } = toRefs(props as MenuProps);
  // 独立菜单只使用自身配置，侧边栏内的菜单同时继承布局状态。
  const sider = hasProvider(LAYOUT_CONTEXT_KEY)
    ? useSiderContext().inject()
    : undefined;
  // 选中的key
  const computedSelectedKeys = useControlValue<string>(
    selectedKeys,
    defaultSelectedKeys.value,
    (val) => {
      emits('update:selectedKeys', val);
    }
  );
  // 收缩状态
  const computedCollapsed = useControlValue<boolean>(
    collapsed,
    defaultCollapsed.value,
    (val) => {
      if (val) {
        computedOpenKeys.value = [];
      }
      emits('update:collapsed', val);
    },
    (val) => {
      return val || (sider?.collapsed.value ?? false);
    }
  );
  // 展开的key
  const computedOpenKeys = useControlValue<string[]>(
    openKeys,
    defaultOpenKeys.value,
    (val) => {
      emits('update:openKeys', val);
    }
  );
  // 解析子菜单弹层的高度限制。
  const popupMaxHeight = computed(() => {
    return getPopupMaxHeight(_popupMaxHeight.value);
  });
  // 处理树形结构
  const slots = useSlots();
  // 扁平化的树节点
  const menuTreeNodes = computed(() => {
    return flattenMenuTree(slots.default?.() || [], MENU_NODE_NAMES);
  });
  // 按顺序记录菜单项宽度，供横向溢出计算使用。
  const menuItemWidths = ref<number[]>([]);
  // 树节点
  const menuTree = computed(() => buildMenuTree(menuTreeNodes.value));
  // 菜单主题优先于侧边栏配置。
  const theme = computed(() => {
    return _theme.value || sider?.theme.value || 'light';
  });
  // 横向宽度检测
  const { max } = useCalcMaxMenuItem({
    menuRef,
    menuItemWidths,
    menuTree,
    mode,
  });

  return {
    computedSelectedKeys,
    computedOpenKeys,
    computedCollapsed,
    levelIndent,
    accordion,
    autoOpen,
    triggerProps,
    tooltipProps,
    mode,
    autoOpenSelected,
    popupMaxHeight,
    autoScrollIntoView,
    scrollConfig,
    theme,
    menuTreeNodes,
    menuTree,
    max,
    menuItemWidths,
    emits,
    breakpoint,
    collapsedWidth: computed(() => valueToPx(collapsedWidth.value)),
  };
};

// 共享菜单树的选择、展开和布局。
export type MenuContext = ReturnType<typeof createMenuContext>;
export const MENU_CONTEXT_KEY: InjectionKey<MenuContext> =
  Symbol('menu-context');

// 由 Menu 提供上下文，后代在缺少提供者时抛错。
export default function useMenuContext() {
  return {
    provide(...args: Parameters<typeof createMenuContext>): MenuContext {
      const context = createMenuContext(...args);
      vueProvide(MENU_CONTEXT_KEY, context);
      return context;
    },
    inject(): MenuContext {
      const context = vueInject(MENU_CONTEXT_KEY);
      if (!context) {
        throw new Error('MenuContext is not provided');
      }
      return context;
    },
  };
}
