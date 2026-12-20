/**
 * The photos picked by a "+" while the quick add screen opens. The chooser opens during
 * the tap (browsers allow it only then), so the files are handed over here.
 */
let pending: File[] = [];

export function setPendingPhotos(files: File[]): void {
  pending = files;
}

/** The picked files, once: a reload of the quick add starts with none. */
export function takePendingPhotos(): File[] {
  const files = pending;
  pending = [];
  return files;
}
