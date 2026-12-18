import { describe, expect, it } from 'vitest';

import { togetherFor } from './together';

describe('togetherFor', () => {
  it('counts whole years, months and days', () => {
    expect(togetherFor('2025-11-18', '2026-12-18')).toEqual({ years: 1, months: 1, days: 0 });
    expect(togetherFor('2025-11-20', '2026-06-25')).toEqual({ years: 0, months: 7, days: 5 });
  });

  it('is zero on the same day', () => {
    expect(togetherFor('2026-12-18', '2026-12-18')).toEqual({ years: 0, months: 0, days: 0 });
  });

  it('borrows days from the previous month', () => {
    expect(togetherFor('2026-01-20', '2026-03-05')).toEqual({ years: 0, months: 1, days: 13 });
    expect(togetherFor('2025-12-20', '2026-01-05')).toEqual({ years: 0, months: 0, days: 16 });
  });

  it('counts a start on the 31st from the last day of shorter months', () => {
    expect(togetherFor('2026-01-31', '2026-02-28')).toEqual({ years: 0, months: 1, days: 0 });
    expect(togetherFor('2026-01-31', '2026-03-31')).toEqual({ years: 0, months: 2, days: 0 });
    expect(togetherFor('2026-01-31', '2026-04-30')).toEqual({ years: 0, months: 3, days: 0 });
  });

  it('handles a 29 February start', () => {
    expect(togetherFor('2024-02-29', '2025-02-28')).toEqual({ years: 1, months: 0, days: 0 });
    expect(togetherFor('2024-02-29', '2028-02-29')).toEqual({ years: 4, months: 0, days: 0 });
  });

  it('is null for a start in the future', () => {
    expect(togetherFor('2026-12-19', '2026-12-18')).toBeNull();
  });
});
