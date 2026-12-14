import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { StorageError, type MediaItem } from './storage';
import { supabaseStorage } from './supabaseStorage';

/** File name of a shared photo, so the receiver sees a JPEG and not a link. */
function sharedPhotoName(item: MediaItem): string {
  return `you-and-me-${item.id}.jpg`;
}

/**
 * Shares the stored photo file (no EXIF or location) through the system share sheet.
 * Uses a fresh short-lived link only to download it; the link itself is never shared.
 * The cached copy is deleted once the share sheet closes. Throws when it cannot share.
 */
export async function sharePhoto(item: MediaItem): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new StorageError('generic');
  const url = (await supabaseStorage.viewUrls([item], 'full')).get(item.id);
  if (!url) throw new StorageError('generic');
  const file = new File(Paths.cache, sharedPhotoName(item));
  if (file.exists) file.delete();
  try {
    await File.downloadFileAsync(url, file);
    await Sharing.shareAsync(file.uri, { mimeType: 'image/jpeg', UTI: 'public.jpeg' });
  } finally {
    if (file.exists) file.delete();
  }
}
