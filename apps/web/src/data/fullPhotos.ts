import type { MediaViewLink } from 'shared';

import { supabase } from '@/lib/supabase';

import type { Photo } from './story';

const BUCKET = 'media';
const LINK_SECONDS = 60 * 60;

/** A full photo's link, or null when it cannot be shown (Drive disconnected, or an error). */
export type FullLinks = Map<string, string | null>;

/**
 * Links to full-size photos, as the app's `viewUrls(items, 'full')`: signed Storage links
 * for photos kept in Supabase, the `media-view-links` function for photos in Drive.
 */
export async function fetchFullLinks(photos: Photo[]): Promise<FullLinks> {
  const links: FullLinks = new Map();
  const client = supabase;
  if (!client || photos.length === 0) return links;
  const stored = photos.filter((photo) => photo.provider === 'supabase');
  const inDrive = photos.filter((photo) => photo.provider === 'gdrive');
  const [signed, linked] = await Promise.all([
    stored.length > 0
      ? client.storage.from(BUCKET).createSignedUrls(
          stored.map((photo) => photo.storageKey),
          LINK_SECONDS,
        )
      : null,
    inDrive.length > 0
      ? client.functions
          .invoke<{ links: MediaViewLink[] }>('media-view-links', {
            body: { mediaIds: inDrive.map((photo) => photo.id) },
          })
          .then(({ data }) => data?.links ?? [])
          .catch(() => [])
      : [],
  ]);
  stored.forEach((photo, index) => {
    links.set(photo.id, signed?.data?.[index]?.signedUrl ?? null);
  });
  for (const photo of inDrive) links.set(photo.id, null);
  for (const link of linked) {
    if ('url' in link) links.set(link.mediaId, link.url);
  }
  return links;
}
