import { MAX_PHOTOS_PER_UPLOAD } from './schemas';

/** Splits `items` into lists of at most `size` (one upload request each), in order. */
export function chunks<T>(items: readonly T[], size: number = MAX_PHOTOS_PER_UPLOAD): T[][] {
  if (!Number.isInteger(size) || size < 1) throw new RangeError('size must be a positive integer');
  const result: T[][] = [];
  for (let start = 0; start < items.length; start += size) {
    result.push(items.slice(start, start + size));
  }
  return result;
}
