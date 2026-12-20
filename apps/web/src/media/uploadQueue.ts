import { chunks, type MediaErrorKey, type PhotoLocation, type PhotoTarget } from 'shared';

import type { PickedPhoto, PreparedPhoto } from './preparePhoto';
import type { UploadProvider, UploadSession } from './storage';
import { uploadErrorKey } from './upload';

export type UploadStatus = 'preparing' | 'waiting' | 'uploading' | 'done' | 'failed';

export interface UploadItem {
  key: string;
  status: UploadStatus;
  /** 0..1 while uploading. */
  progress: number;
  /** An object URL of the thumbnail, revoked when the item leaves the list. */
  previewUrl: string | null;
  error: MediaErrorKey | null;
  /** From the photo's EXIF at pick time, before it is prepared. */
  takenAt: string | null;
  /** In memory only: used to group photos, never sent. */
  location: PhotoLocation | null;
  prepared?: PreparedPhoto;
  /** Kept after a failed transfer so a retry re-sends to the same reserved slot. */
  session?: UploadSession;
}

export interface UploadState {
  items: UploadItem[];
  busy: boolean;
}

export interface UploadQueueDeps {
  provider: UploadProvider;
  prepare: (picked: PickedPhoto) => Promise<PreparedPhoto>;
  preview: (blob: Blob) => string | null;
  revoke: (url: string) => void;
}

/**
 * Photos picked on a screen and their upload to a moment or a milestone, as in the app:
 * prepared one at a time, one request to reserve space per 20 photos, then each photo sent
 * with its own progress. A failed photo can be retried alone.
 */
export function createUploadQueue(deps: UploadQueueDeps) {
  let state: UploadState = { items: [], busy: false };
  const listeners = new Set<() => void>();

  const set = (next: Partial<UploadState>) => {
    state = { ...state, ...next };
    for (const listener of listeners) listener();
  };
  const patch = (key: string, changes: Partial<UploadItem>) =>
    set({ items: state.items.map((item) => (item.key === key ? { ...item, ...changes } : item)) });
  const drop = (items: readonly UploadItem[]) => {
    for (const item of items) if (item.previewUrl) deps.revoke(item.previewUrl);
  };

  /** Adds picked photos and prepares them one at a time (phones run out of memory otherwise). */
  async function add(picked: readonly PickedPhoto[]): Promise<void> {
    if (picked.length === 0) return;
    set({
      items: [
        ...state.items,
        ...picked.map<UploadItem>((photo) => ({
          key: photo.key,
          status: 'preparing',
          progress: 0,
          previewUrl: null,
          error: null,
          takenAt: photo.takenAt,
          location: photo.location,
        })),
      ],
    });
    for (const photo of picked) {
      try {
        const prepared = await deps.prepare(photo);
        // Removed while it was being prepared.
        if (!state.items.some((item) => item.key === photo.key)) continue;
        patch(photo.key, { status: 'waiting', prepared, previewUrl: deps.preview(prepared.thumb) });
      } catch {
        patch(photo.key, { status: 'failed', error: 'media.errors.generic' });
      }
    }
  }

  function remove(key: string) {
    drop(state.items.filter((item) => item.key === key));
    set({ items: state.items.filter((item) => item.key !== key) });
  }

  /** Drops the stored photos from the list (they show as thumbnails once reloaded). */
  function removeDone() {
    const done = state.items.filter((item) => item.status === 'done');
    if (done.length === 0) return;
    drop(done);
    set({ items: state.items.filter((item) => item.status !== 'done') });
  }

  function clear() {
    drop(state.items);
    set({ items: [] });
  }

  /**
   * Uploads the waiting and failed photos (only those in `keys`, when given); true when
   * every one of them is stored.
   */
  async function upload(destination: PhotoTarget, keys?: readonly string[]): Promise<boolean> {
    const inScope = (item: UploadItem) => !keys || keys.includes(item.key);
    const allDone = () => state.items.filter(inScope).every((item) => item.status === 'done');
    const targets = state.items.filter(
      (item): item is UploadItem & { prepared: PreparedPhoto } =>
        inScope(item) &&
        (item.status === 'waiting' || item.status === 'failed') &&
        item.prepared !== undefined,
    );
    if (targets.length === 0) return allDone();
    set({ busy: true });
    try {
      // Reserve space for the photos that have no slot yet, in requests of at most 20.
      for (const batch of chunks(targets.filter((item) => !item.session))) {
        try {
          const sessions = await deps.provider.createUploadSessions(
            destination,
            batch.map((item) => item.prepared.info),
          );
          batch.forEach((item, index) => patch(item.key, { session: sessions[index] }));
        } catch (error) {
          const key = uploadErrorKey(error);
          batch.forEach((item) => patch(item.key, { status: 'failed', error: key }));
        }
      }

      const sent: string[] = [];
      for (const target of targets) {
        const item = state.items.find((entry) => entry.key === target.key);
        if (!item?.session || !item.prepared) continue;
        patch(item.key, { status: 'uploading', progress: 0, error: null });
        try {
          await deps.provider.upload(item.session, item.prepared, (progress) =>
            patch(item.key, { progress }),
          );
          sent.push(item.key);
        } catch (error) {
          patch(item.key, { status: 'failed', error: uploadErrorKey(error) });
        }
      }

      const byMedia = new Map<string, string>();
      for (const item of state.items) {
        if (item.session && sent.includes(item.key)) byMedia.set(item.session.mediaId, item.key);
      }
      const patchMedia = (id: string, changes: Partial<UploadItem>) => {
        const key = byMedia.get(id);
        if (key) patch(key, changes);
      };
      // Mark the sent photos ready, in requests of at most 20.
      for (const batch of chunks([...byMedia.keys()])) {
        try {
          const result = await deps.provider.complete(batch);
          for (const id of result.ready) patchMedia(id, { status: 'done', progress: 1 });
          // Removed by the server: the next retry asks for a new slot.
          for (const id of result.failed) {
            patchMedia(id, {
              status: 'failed',
              error: 'media.errors.uploadFailed',
              session: undefined,
            });
          }
        } catch (error) {
          for (const id of batch) {
            patchMedia(id, { status: 'failed', error: uploadErrorKey(error) });
          }
        }
      }
    } finally {
      set({ busy: false });
    }
    return allDone();
  }

  return {
    getState: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    add,
    remove,
    removeDone,
    clear,
    upload,
  };
}

export type UploadQueue = ReturnType<typeof createUploadQueue>;
