import type {
  MediaCompleteResponse,
  MediaUploadResponse,
  MediaViewLink,
  PhotoUpload,
} from 'shared';

import { envResult } from '@/lib/env';
import { supabase } from '@/lib/supabase';

import { invoke } from './invoke';
import { StorageError, type StorageProvider, type UploadSession } from './storage';

const BUCKET = 'media';
const VIEW_URL_SECONDS = 60 * 60;

/**
 * PUT of one JPEG with progress (fetch cannot report upload progress): to a signed Storage
 * upload, or to a Google Drive resumable session URL, which is itself the credential.
 */
function put(upload: PhotoUpload, file: Blob, onProgress: (loaded: number) => void): Promise<void> {
  if (!envResult.success) return Promise.reject(new StorageError('generic'));
  const { EXPO_PUBLIC_SUPABASE_URL: url, EXPO_PUBLIC_SUPABASE_ANON_KEY: anonKey } = envResult.data;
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

  async viewUrls(items, variant) {
    const urls = new Map<string, string>();
    if (!supabase || items.length === 0) return urls;
    // Thumbnails, and full photos kept in Supabase: signed Storage links.
    const stored =
      variant === 'thumb' ? items : items.filter((item) => item.provider === 'supabase');
    const inDrive =
      variant === 'thumb'
        ? []
        : items.filter((item) => item.provider === 'gdrive' && item.available);
    const [signed, linked] = await Promise.all([
      stored.length > 0
        ? supabase.storage.from(BUCKET).createSignedUrls(
            stored.map((item) => (variant === 'thumb' ? item.thumbKey : item.storageKey)),
            VIEW_URL_SECONDS,
          )
        : null,
      // Full Drive photos: signed links to the media-file function, which streams them.
      inDrive.length > 0
        ? invoke<{ links: MediaViewLink[] }>('media-view-links', {
            mediaIds: inDrive.map((item) => item.id),
          }).catch(() => ({ links: [] }))
        : null,
    ]);
    signed?.data?.forEach((entry, index) => {
      const item = stored[index];
      if (item && entry.signedUrl) urls.set(item.id, entry.signedUrl);
    });
    for (const link of linked?.links ?? []) {
      if ('url' in link) urls.set(link.mediaId, link.url);
    }
    return urls;
  },

  async remove(items) {
    if (items.length === 0) return;
    // The server applies each photo's destination rules (Supabase or Google Drive).
    await invoke<{ removed: string[] }>('media-remove', { mediaIds: items.map((item) => item.id) });
  },
};
