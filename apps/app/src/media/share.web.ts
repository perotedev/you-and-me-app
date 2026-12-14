import { StorageError, type MediaItem } from './storage';
import { supabaseStorage } from './supabaseStorage';

function sharedPhotoName(item: MediaItem): string {
  return `you-and-me-${item.id}.jpg`;
}

/** Saves a file through a temporary link the browser downloads. */
function download(file: File): void {
  const href = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = href;
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Give the browser time to start the download before the link is revoked.
  setTimeout(() => URL.revokeObjectURL(href), 10_000);
}

/**
 * Shares the stored photo file through the browser's share sheet when it can share files,
 * otherwise downloads it as a JPEG. The short-lived link is used only to fetch the file.
 * Closing the share sheet is not an error. Throws when the photo cannot be fetched.
 */
export async function sharePhoto(item: MediaItem): Promise<void> {
  const url = (await supabaseStorage.viewUrls([item], 'full')).get(item.id);
  if (!url) throw new StorageError('generic');
  const response = await fetch(url);
  if (!response.ok) throw new StorageError('generic');
  const file = new File([await response.blob()], sharedPhotoName(item), { type: 'image/jpeg' });

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      // The share sheet can refuse after the download (for example when the tap is too old):
      // fall back to downloading instead of failing.
      if (!(error instanceof DOMException && error.name === 'NotAllowedError')) throw error;
    }
  }
  download(file);
}
