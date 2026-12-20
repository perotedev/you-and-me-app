import { useEffect, useState, useSyncExternalStore } from 'react';

import { preparePhoto, readPicked } from './preparePhoto';
import type { UploadProvider } from './storage';
import { createUploadQueue, type UploadQueue, type UploadState } from './uploadQueue';
import { mediaUploads } from './upload';

export type { UploadItem, UploadStatus } from './uploadQueue';

export interface UsePhotoUploads extends UploadState {
  /** Reads and prepares picked files, keeping at most `limit` photos in the list. */
  pick: (files: readonly File[], limit: number) => Promise<number>;
  remove: UploadQueue['remove'];
  removeDone: UploadQueue['removeDone'];
  upload: UploadQueue['upload'];
  clear: UploadQueue['clear'];
}

/** Picked photos and their upload, for one screen; previews are freed on unmount. */
export function usePhotoUploads(provider: UploadProvider = mediaUploads): UsePhotoUploads {
  const [queue] = useState(() =>
    createUploadQueue({
      provider,
      prepare: preparePhoto,
      preview: (blob) => URL.createObjectURL(blob),
      revoke: (url) => URL.revokeObjectURL(url),
    }),
  );
  const state = useSyncExternalStore(queue.subscribe, queue.getState);
  useEffect(() => () => queue.clear(), [queue]);

  async function pick(files: readonly File[], limit: number): Promise<number> {
    const room = Math.max(0, limit - queue.getState().items.length);
    const kept = files.slice(0, room);
    if (kept.length === 0) return 0;
    await queue.add(await readPicked(kept));
    return kept.length;
  }

  return {
    ...state,
    pick,
    remove: queue.remove,
    removeDone: queue.removeDone,
    upload: queue.upload,
    clear: queue.clear,
  };
}
