import {
  mediaErrorKey,
  SUPABASE_STORAGE_QUOTA_BYTES,
  type MediaCompleteResponse,
  type MediaErrorKey,
  type MediaUploadResponse,
  type PhotoUpload,
} from 'shared';

import { env } from '@/lib/env';

import { fetchDrives, fetchUsage } from './drive';
import { invoke } from './invoke';
import { StorageError, type UploadProvider, type UploadSession } from './storage';

export { invoke };

const BUCKET = 'media';

/** The translation key for any failure; server messages are never shown. */
export const uploadErrorKey = (error: unknown): MediaErrorKey =>
  error instanceof StorageError ? mediaErrorKey(error.code) : 'media.errors.generic';

/**
 * PUT of one JPEG with progress (fetch cannot report upload progress): to a signed Storage
 * upload, or to a Google Drive resumable session URL, which is itself the credential.
 */
function put(upload: PhotoUpload, file: Blob, onProgress: (loaded: number) => void): Promise<void> {
  if (!env.success) return Promise.reject(new StorageError('generic'));
  const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: anonKey } = env.data;
  let target: string;
  if (upload.kind === 'gdrive') {
    target = upload.url;
  } else {
    const path = upload.path.split('/').map(encodeURIComponent).join('/');
    target = `${url}/storage/v1/object/upload/sign/${BUCKET}/${path}?token=${encodeURIComponent(upload.token)}`;
  }
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('PUT', target);
    request.setRequestHeader('content-type', 'image/jpeg');
    if (upload.kind === 'supabase') {
      request.setRequestHeader('apikey', anonKey);
      request.setRequestHeader('x-upsert', 'false');
    }
    request.upload.onprogress = (event) => onProgress(event.loaded);
    request.onload = () =>
      request.status >= 200 && request.status < 300
        ? resolve()
        : reject(new StorageError('upload_failed'));
    request.onerror = () => reject(new StorageError('upload_failed'));
    request.send(file);
  });
}

/** The media functions, as the Expo app calls them. */
export const mediaUploads: UploadProvider = {
  async createUploadSessions(target, files) {
    const data = await invoke<MediaUploadResponse>('media-upload', { ...target, files });
    return data.uploads satisfies UploadSession[];
  },

  async upload(session, files, onProgress) {
    const total = files.photo.size + files.thumb.size;
    let photoSent = 0;
    let thumbSent = 0;
    const report = () => onProgress(Math.min(1, (photoSent + thumbSent) / total));
    await Promise.all([
      put(session.photo, files.photo, (loaded) => {
        photoSent = loaded;
        report();
      }),
      put({ kind: 'supabase', ...session.thumb }, files.thumb, (loaded) => {
        thumbSent = loaded;
        report();
      }),
    ]);
    onProgress(1);
  },

  async complete(mediaIds) {
    return invoke<MediaCompleteResponse>('media-complete', { mediaIds });
  },

  async remove(mediaIds) {
    if (mediaIds.length === 0) return;
    // The server applies each photo's destination rules (Supabase or Google Drive).
    await invoke<{ removed: string[] }>('media-remove', { mediaIds });
  },
};

/**
 * Whether `bytes` more fit in the couple's storage: always true with any connected Drive
 * (the sender's photos go to their own or the partner's, and Google enforces its own limit),
 * else checked against the Supabase quota. Undefined when it could not be read; the server
 * still enforces the quota on every reservation.
 */
export async function hasRoomFor(coupleId: string, bytes: number): Promise<boolean | undefined> {
  const drives = await fetchDrives(coupleId);
  if (drives === undefined) return undefined;
  if (drives.length > 0) return true;
  const used = await fetchUsage(coupleId);
  if (used === undefined) return undefined;
  return used + bytes <= SUPABASE_STORAGE_QUOTA_BYTES;
}
