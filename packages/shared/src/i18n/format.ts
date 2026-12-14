export type DateStyle = 'short' | 'long' | 'month';

const DATE_OPTIONS: Readonly<Record<DateStyle, Intl.DateTimeFormatOptions>> = {
  // Numeric parts with a four-digit year: 14/02/2026 (pt-BR), 2/14/2026 (en-US).
  short: { day: 'numeric', month: 'numeric', year: 'numeric' },
  // Month name in the language: 14 de fevereiro de 2026, February 14, 2026.
  long: { dateStyle: 'long' },
  // Month name and year, for headings: dezembro de 2026, December 2026.
  month: { month: 'long', year: 'numeric' },
};

/** Formats a calendar date in the given formatting locale (see `formattingLocale`). */
export function formatDate(date: Date, style: DateStyle, locale: string): string {
  return new Intl.DateTimeFormat(locale, DATE_OPTIONS[style]).format(date);
}

/**
 * Formats a moment in time, for example a deadline: 15 de dezembro, 21:30 (pt-BR), December 15,
 * 9:30 PM (en-US). Shown in the device time zone unless `timeZone` is given (tests).
 */
export function formatDateTime(date: Date, locale: string, timeZone?: string): string {
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    hour: 'numeric',
    minute: '2-digit',
    timeZone,
  }).format(date);
}

/** Formats a number with the formatting locale's separators. */
export function formatNumber(value: number, locale: string): string {
  return new Intl.NumberFormat(locale).format(value);
}
