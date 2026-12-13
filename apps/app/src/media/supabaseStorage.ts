import type { MediaCompleteResponse, MediaUploadResponse, SignedUpload } from 'shared';

import { envResult } from '@/lib/env';
import { supabase } from '@/lib/supabase';

import { StorageError, type StorageProvider, type UploadSession } from './storage';

const BUCKET = 'media';
const VIEW_URL_SECONDS = 60 * 60;

/** Calls a media function; its `{ error: code }` answers become StorageError. */
async function invoke<T>(name: string, body: Record<string, unknown>): Promise<T> {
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

/** PUT to a signed upload URL with progress (fetch cannot report upload progress). */
function put(
  upload: SignedUpload,
  file: Blob,
  onProgress: (loaded: number) => void,
): Promise<void> {
  if (!envResult.success) return Promise.reject(new StorageError('generic'));
  const { EXPO_PUBLIC_SUPABASE_URL: url, EXPO_PUBLIC_SUPABASE_ANON_KEY: anonKey } = envResult.data;
  const path = upload.path.split('/').map(encodeURIComponent).join('/');
  const target = `${url}/storage/v1/object/upload/sign/${BUCKET}/${path}?token=${encodeURIComponent(upload.token)}`;
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('PUT', target);
    request.setRequestHeader('apikey', anonKey);
    request.setRequestHeader('content-type', 'image/jpeg');
    request.setRequestHeader('x-upsert', 'false');
    request.upload.onprogress = (event) => onProgress(event.loaded);
    request.onload = () =>
      request.status >= 200 && request.status < 300
        ? resolve()
        : reject(new StorageError('upload_failed'));
    request.onerror = () => reject(new StorageError('upload_failed'));
    request.send(file);
  });
}

export const supabaseStorage: StorageProvider = {
  async createUploadSessions(momentId, files) {
    const data = await invoke<MediaUploadResponse>('media-upload', { momentId, files });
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
      put(session.thumb, files.thumb, (loaded) => {
        thumbSent = loaded;
        report();
      }),
    ]);
    onProgress(1);
  },

  async complete(mediaIds) {
    return invoke<MediaCompleteResponse>('media-complete', { mediaIds });
  },

  async viewUrls(items, variant) {
    const urls = new Map<string, string>();
    if (!supabase || items.length === 0) return urls;
    const keys = items.map((item) => (variant === 'thumb' ? item.thumbKey : item.storageKey));
    const { data } = await supabase.storage.from(BUCKET).createSignedUrls(keys, VIEW_URL_SECONDS);
    data?.forEach((entry, index) => {
      const item = items[index];
      if (item && entry.signedUrl) urls.set(item.id, entry.signedUrl);
    });
    return urls;
  },

  async remove(items) {
    if (!supabase) throw new StorageError('generic');
    if (items.length === 0) return;
    // Files first: if this fails the rows stay, so nothing is counted but unreachable.
    const { error: filesError } = await supabase.storage
      .from(BUCKET)
      .remove(items.flatMap((item) => [item.storageKey, item.thumbKey]));
    if (filesError) throw new StorageError('generic');
    const { error } = await supabase
      .from('media')
      .delete()
      .in(
        'id',
        items.map((item) => item.id),
      );
    if (error) throw new StorageError('generic');
  },
};
