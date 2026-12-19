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
 * Shares a photo file through the phone's share sheet when the browser can share files,
 * otherwise downloads it, as the app's web share does. The short-lived link is used only to
 * fetch the file. Closing the share sheet is not an error. Throws when the photo cannot be
 * fetched.
 */
export async function sharePhoto(id: string, url: string): Promise<void> {
  const response = await fetch(url);
  if (!response.ok) throw new Error('fetch failed');
  const blob = await response.blob();
  const file = new File([blob], `you-and-me-${id}.jpg`, { type: blob.type || 'image/jpeg' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      // The share sheet can refuse after the download (the tap is too old): download instead.
      if (!(error instanceof DOMException && error.name === 'NotAllowedError')) throw error;
    }
  }
  download(file);
}
