import {
  InjectionKey,
  provide as vueProvide,
  inject as vueInject,
  toRefs,
  computed,
  useSlots,
  onBeforeUnmount,
} from 'vue';
import {
  UploadProps as _UploadProps,
  UploadEmits,
  FileItem,
  UploadSlots,
} from '../type';
import { RecordType, Required } from '@shared/type';
import { useControlValue, isFunction } from '@shared/utils';

type UploadProps = Required<_UploadProps>;

// 初始化上传列表、文件限制和移除动作。
const createUploadContext = (props: RecordType, emits: UploadEmits) => {
  const {
    fileList,
    defaultFileList,
    disabled,
    multiple,
    draggable,
    directory,
    limit,
    tip,
    listType,
    imageLoading,
    download,
    showLink,
    customIcon,
    imagePreview,
    showRemoveButton,
    showPreviewButton,
    accept: _accept,
  } = toRefs(props as UploadProps);
  const { name, onBeforeUpload, onBeforeRemove, onButtonClick } =
    props as UploadProps;
  // 上传列表和操作按钮共用的自定义插槽。
  const slots = useSlots() as UploadSlots;
  //   受控的fileList
  const computedFileList = useControlValue<FileItem[]>(
    fileList,
    defaultFileList.value,
    (val) => {
      computedFileList.value.forEach((v) => {
        if (!v.url) return;
        URL.revokeObjectURL(v.url);
      });
      (val as FileItem[]).forEach((v) => {
        v.url = v.file ? URL.createObjectURL(v.file) : v.url;
      });
      emits('update:fileList', val);
    }
  );
  // 图片列表仅接收图片，文本列表沿用传入的文件类型。
  const accept = computed(() => {
    return listType.value != 'text' ? 'image/*' : _accept.value;
  });
  // 处理删除文件
  const handleDelFile = async (fileItem: FileItem) => {
    let isDel = true;
    try {
      isDel = await onBeforeRemove?.(fileItem);
    } catch {
      isDel = false;
    }
    if (!isDel && isFunction(onBeforeRemove)) return;
    computedFileList.value = computedFileList.value.filter(
      (v) => v.uid != fileItem.uid
    );
    emits('change', computedFileList.value, []);
  };
  // 上传组件卸载时释放预览地址。
  onBeforeUnmount(() => {
    computedFileList.value.forEach((v) => {
      if (!v.url) return;
      URL.revokeObjectURL(v.url);
    });
  });

  return {
    computedFileList,
    accept,
    disabled,
    directory,
    multiple,
    draggable,
    limit,
    tip,
    listType,
    imageLoading,
    showLink,
    download,
    customIcon,
    imagePreview,
    showRemoveButton,
    showPreviewButton,
    name,
    slots,
    onBeforeUpload,
    onButtonClick,
    handleDelFile,
    emits,
  };
};

// 共享上传列表、文件限制和移除动作。
export type UploadContext = ReturnType<typeof createUploadContext>;
const UPLOAD_CONTEXT_KEY: InjectionKey<UploadContext> =
  Symbol('upload-context');

// 由 Upload 提供上下文，后代在缺少提供者时抛错。
export default function useUploadContext() {
  return {
    provide(...args: Parameters<typeof createUploadContext>): UploadContext {
      const context = createUploadContext(...args);
      vueProvide(UPLOAD_CONTEXT_KEY, context);
      return context;
    },
    inject(): UploadContext {
      const context = vueInject(UPLOAD_CONTEXT_KEY);
      if (!context) {
        throw new Error('UploadContext is not provided');
      }
      return context;
    },
  };
}
