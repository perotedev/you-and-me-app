import {
  mediaErrorKey,
  SUPABASE_STORAGE_QUOTA_BYTES,
  type MediaCompleteResponse,
  type MediaErrorKey,
  type MediaUploadResponse,
  type PhotoUpload,
} from 'shared';

import { env } from '@/lib/env';
import { supabase } from '@/lib/supabase';

import { StorageError, type UploadProvider, type UploadSession } from './storage';

const BUCKET = 'media';

/** The translation key for any failure; server messages are never shown. */
export const uploadErrorKey = (error: unknown): MediaErrorKey =>
  error instanceof StorageError ? mediaErrorKey(error.code) : 'media.errors.generic';

/** Calls a media function; its `{ error: code }` answers become StorageError. */
export async function invoke<T>(name: string, body: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new StorageError('generic');
  const { data, error } = await supabase.functions.invoke<T>(name, { body });
  if (error) {
    let code = 'generic';
    const response = (error as { context?: unknown }).context;
    if (response instanceof Response) {
      const payload = (await response.json().catch(() => null)) as { error?: unknown } | null;
      if (typeof payload?.error === 'string') code = payload.error;
    }
    throw new StorageError(code);
  }
  if (!data) throw new StorageError('generic');
  return data;
}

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
 * Whether `bytes` more fit in the couple's storage: always true with a connected Drive
 * (Google enforces its own limit), else checked against the Supabase quota. Undefined when
 * it could not be read; the server still enforces the quota on every reservation.
 */
export async function hasRoomFor(coupleId: string, bytes: number): Promise<boolean | undefined> {
  if (!supabase) return undefined;
  const drive = await supabase
    .from('drive_connections')
    .select('connected_by')
    .eq('couple_id', coupleId)
    .eq('status', 'connected')
    .maybeSingle();
  if (drive.error) return undefined;
  if (drive.data) return true;
  const usage = await supabase.rpc('media_usage', { target: coupleId });
  if (usage.error) return undefined;
  return Number(usage.data) + bytes <= SUPABASE_STORAGE_QUOTA_BYTES;
}
