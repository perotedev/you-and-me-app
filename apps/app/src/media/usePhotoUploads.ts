import { useCallback, useRef, useState } from 'react';
import {
  chunks,
  mediaErrorKey,
  type MediaErrorKey,
  type PhotoLocation,
  type PhotoTarget,
} from 'shared';

import type { PhotoSource } from './photoSource';
import { pickPhotos, preparePhoto, type PickedPhoto, type PreparedPhoto } from './preparePhoto';
import { StorageError, type StorageProvider, type UploadSession } from './storage';
import { supabaseStorage } from './supabaseStorage';

export type UploadStatus = 'preparing' | 'waiting' | 'uploading' | 'done' | 'failed';

export interface UploadItem {
  key: string;
  status: UploadStatus;
  /** 0..1 while uploading. */
  progress: number;
  previewUri: string | null;
  error: MediaErrorKey | null;
  /** From the photo's EXIF at pick time, before it is prepared. */
  takenAt: string | null;
  /** On the device only: used to group photos, never sent. */
  location: PhotoLocation | null;
  prepared?: PreparedPhoto;
  /** Kept after a failed transfer so a retry re-sends to the same reserved slot. */
  session?: UploadSession;
}

export interface UsePhotoUploads {
  items: UploadItem[];
  busy: boolean;
  /** Opens the picker for as many photos as are still allowed. */
  pick: (limit: number, source?: PhotoSource) => Promise<number>;
  remove: (key: string) => void;
  /**
   * Uploads the waiting and failed photos (only those in `keys`, when given) to a moment or
   * a milestone; true when every one of them is stored.
   */
  upload: (destination: PhotoTarget, keys?: readonly string[]) => Promise<boolean>;
  clear: () => void;
}

const errorKey = (error: unknown): MediaErrorKey =>
  error instanceof StorageError ? mediaErrorKey(error.code) : 'media.errors.generic';

/**
 * Photos picked on a form and their upload to a moment: device processing, one request to
 * reserve space for all of them, then each photo sent with its own progress. A failed photo
 * can be retried alone.
 */
export function usePhotoUploads(provider: StorageProvider = supabaseStorage): UsePhotoUploads {
  const [items, setItems] = useState<UploadItem[]>([]);
  const [busy, setBusy] = useState(false);
  // The latest items, for async steps that outlive a render.
  const current = useRef<UploadItem[]>([]);

  const commit = useCallback((next: UploadItem[]) => {
    current.current = next;
    setItems(next);
  }, []);

  const patch = useCallback(
    (key: string, changes: Partial<UploadItem>) =>
      commit(current.current.map((item) => (item.key === key ? { ...item, ...changes } : item))),
    [commit],
  );

  const prepare = useCallback(
    async (picked: PickedPhoto) => {
      try {
        const prepared = await preparePhoto(picked);
        patch(picked.key, { status: 'waiting', prepared, previewUri: prepared.previewUri });
      } catch {
        patch(picked.key, { status: 'failed', error: 'media.errors.generic' });
      }
    },
    [patch],
  );

  const pick = useCallback(
    async (limit: number, source: PhotoSource = 'library') => {
      const picked = await pickPhotos(limit, source);
      if (picked.length === 0) return 0;
      commit([
        ...current.current,
        ...picked.map<UploadItem>((photo) => ({
          key: photo.key,
          status: 'preparing',
          progress: 0,
          previewUri: null,
          error: null,
          takenAt: photo.takenAt,
          location: photo.location,
        })),
      ]);
      // One at a time: decoding many full-size photos at once can exhaust a phone's memory.
      for (const photo of picked) await prepare(photo);
      return picked.length;
    },
    [commit, prepare],
  );

  const remove = useCallback(
    (key: string) => commit(current.current.filter((item) => item.key !== key)),
    [commit],
  );

  const clear = useCallback(() => commit([]), [commit]);

  const upload = useCallback(
    async (destination: PhotoTarget, keys?: readonly string[]) => {
      const inScope = (item: UploadItem) => !keys || keys.includes(item.key);
      const allDone = () => current.current.filter(inScope).every((item) => item.status === 'done');
      const targets = current.current.filter(
        (item) =>
          inScope(item) && (item.status === 'waiting' || item.status === 'failed') && item.prepared,
      );
      if (targets.length === 0) return allDone();
      setBusy(true);
      try {
        // Reserve space for the photos that have no slot yet, in requests of at most 20.
        for (const batch of chunks(targets.filter((item) => !item.session))) {
          try {
            const sessions = await provider.createUploadSessions(
              destination,
              batch.map((item) => item.prepared!.info),
            );
            batch.forEach((item, index) => patch(item.key, { session: sessions[index] }));
          } catch (error) {
            const key = errorKey(error);
            batch.forEach((item) => patch(item.key, { status: 'failed', error: key }));
          }
        }

        const sent: string[] = [];
        for (const target of targets) {
          const item = current.current.find((entry) => entry.key === target.key);
          if (!item?.session || !item.prepared) continue;
          patch(item.key, { status: 'uploading', progress: 0, error: null });
          try {
            await provider.upload(item.session, item.prepared, (progress) =>
              patch(item.key, { progress }),
            );
            sent.push(item.key);
          } catch (error) {
            patch(item.key, { status: 'failed', error: errorKey(error) });
          }
        }

        const byMedia = new Map(
          current.current
            .filter((item) => sent.includes(item.key) && item.session)
            .map((item) => [item.session!.mediaId, item.key]),
        );
        // Mark the sent photos ready, in requests of at most 20.
        for (const batch of chunks([...byMedia.keys()])) {
          try {
            const result = await provider.complete(batch);
            for (const id of result.ready) patch(byMedia.get(id)!, { status: 'done', progress: 1 });
            // Removed by the server: the next retry asks for a new slot.
            for (const id of result.failed) {
              patch(byMedia.get(id)!, {
                status: 'failed',
                error: 'media.errors.uploadFailed',
                session: undefined,
              });
            }
          } catch (error) {
            for (const id of batch) {
              patch(byMedia.get(id)!, { status: 'failed', error: errorKey(error) });
            }
          }
        }
      } finally {
        setBusy(false);
      }
      return allDone();
    },
    [patch, provider],
  );

  return { items, busy, pick, remove, upload, clear };
}
