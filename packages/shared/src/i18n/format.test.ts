import { describe, expect, it } from 'vitest';

import { formatDate, formatDateTime, formatNumber } from './format';

// February 14, 2026, as a local calendar date.
const valentines = new Date(2026, 1, 14);

describe('formatDate', () => {
  it('formats a short date in pt-BR as day/month/year', () => {
    expect(formatDate(valentines, 'short', 'pt-BR')).toBe('14/02/2026');
  });

  it('formats a short date in en-US as month/day/year', () => {
    expect(formatDate(valentines, 'short', 'en-US')).toBe('2/14/2026');
  });

  it('formats a long date with the month name in the language', () => {
    expect(formatDate(valentines, 'long', 'pt-BR')).toBe('14 de fevereiro de 2026');
    expect(formatDate(valentines, 'long', 'en-US')).toBe('February 14, 2026');
    expect(formatDate(valentines, 'long', 'es')).toBe('14 de febrero de 2026');
  });

  it('formats a month heading with the month name and year', () => {
    expect(formatDate(valentines, 'month', 'pt-BR')).toBe('fevereiro de 2026');
    expect(formatDate(valentines, 'month', 'en-US')).toBe('February 2026');
    expect(formatDate(valentines, 'month', 'es')).toBe('febrero de 2026');
  });
});

describe('formatDateTime', () => {
  const deadline = new Date('2026-12-15T21:30:00Z');

  it.each([
    ['pt-BR', 'dezembro', '21:30'],
    ['en-US', 'December', '9:30'],
    ['es', 'diciembre', '21:30'],
  ])('shows the day, the month name and the time in %s', (locale, month, time) => {
    const text = formatDateTime(deadline, locale, 'UTC');
    expect(text).toContain('15');
    expect(text).toContain(month);
    expect(text).toContain(time);
  });
});

describe('formatNumber', () => {
  it('uses the language separators', () => {
    expect(formatNumber(1000.5, 'pt-BR')).toBe('1.000,5');
    expect(formatNumber(1000.5, 'en-US')).toBe('1,000.5');
  });
});
