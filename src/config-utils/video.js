export const shouldRecordVideo = (mode, isRealDevice = false) => {
  // ФИКС: Отключаем запись видео на реальных устройствах (screenrecord не всегда работает)
  if (isRealDevice) {
    return false;
  }
  return mode !== 'none';
};

export const shouldAlwaysAttachVideo = (mode) => mode === 'always';

export default {
  shouldRecordVideo,
  shouldAlwaysAttachVideo,
};
