const KB = 1024;
const MB = 1024 * KB;

/**
 * A byte count for people, in the formatting locale: "12 MB", "11,5 MB", "400 kB".
 * Binary units (1 MB = 1024 × 1024 bytes), matching how the quota is defined.
 */
export function formatBytes(bytes: number, locale: string): string {
  const [value, unit] = bytes >= MB ? [bytes / MB, 'megabyte'] : [bytes / KB, 'kilobyte'];
  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit,
    unitDisplay: 'short',
    maximumFractionDigits: value < 10 ? 1 : 0,
  }).format(value);
}
