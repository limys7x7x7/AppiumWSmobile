export const shouldRecordVideo = (mode) => mode !== 'none';
export const shouldAlwaysAttachVideo = (mode) => mode === 'always';

export default {
  shouldRecordVideo,
  shouldAlwaysAttachVideo,
};
