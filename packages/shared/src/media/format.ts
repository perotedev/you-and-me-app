const KB = 1024;
const MB = 1024 * KB;
const GB = 1024 * MB;
const TB = 1024 * GB;

/** Largest unit first: the first one the count reaches is used. */
const UNITS: readonly [number, string][] = [
  [TB, 'terabyte'],
  [GB, 'gigabyte'],
  [MB, 'megabyte'],
];

/**
 * A byte count for people, in the formatting locale: "12 MB", "1,5 MB", "400 kB", "15 GB".
 * Binary units (1 MB = 1024 × 1024 bytes), matching how the quota and Google count.
 */
export function formatBytes(bytes: number, locale: string): string {
  const [size, unit] = UNITS.find(([step]) => bytes >= step) ?? [KB, 'kilobyte'];
  const value = bytes / size;
  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit,
    unitDisplay: 'short',
    maximumFractionDigits: value < 10 ? 1 : 0,
  }).format(value);
}
