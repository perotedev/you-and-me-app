export type DateStyle = 'short' | 'long';

const DATE_OPTIONS: Readonly<Record<DateStyle, Intl.DateTimeFormatOptions>> = {
  // Numeric parts with a four-digit year: 14/02/2026 (pt-BR), 2/14/2026 (en-US).
  short: { day: 'numeric', month: 'numeric', year: 'numeric' },
  // Month name in the language: 14 de fevereiro de 2026, February 14, 2026.
  long: { dateStyle: 'long' },
};

/** Formats a calendar date in the given formatting locale (see `formattingLocale`). */
export function formatDate(date: Date, style: DateStyle, locale: string): string {
  return new Intl.DateTimeFormat(locale, DATE_OPTIONS[style]).format(date);
}

/** Formats a number with the formatting locale's separators. */
export function formatNumber(value: number, locale: string): string {
  return new Intl.NumberFormat(locale).format(value);
}
