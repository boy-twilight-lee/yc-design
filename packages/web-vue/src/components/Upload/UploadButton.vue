<template>
  <div class="yc-upload-button">
    <yc-button :disabled="disabled" type="primary">
      <template #icon>
        <icon-upload />
      </template>
      {{ t('upload.buttonText') }}
    </yc-button>
    <div v-if="tip" class="yc-upload-tip text-ellipsis">
      {{ tip }}
    </div>
  </div>
</template>

<script lang="ts" setup>
import { useUploadContext } from './hooks';
import { IconUpload } from '@shared/icons';
import { useI18n } from '@shared/utils';
import YcButton from '@/components/Button';
// 注入
const { tip, disabled } = useUploadContext().inject();
// 国际化
const { t } = useI18n();
</script>

<style lang="less">
@import './style/upload.less';
</style>
