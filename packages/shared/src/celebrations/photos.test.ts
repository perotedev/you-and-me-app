import { describe, expect, it } from 'vitest';

import type { Celebration } from './celebrations';
import { celebratedDate, type DatedPhoto, nearestPhoto } from './photos';

const DAY = '2026-12-18';

function photo(id: string, from: string, to = from): DatedPhoto {
  return { id, from, to };
}

function celebration(overrides: Partial<Celebration>): Celebration {
  return {
    key: 'k',
    type: 'monthiversary',
    date: '2026-12-18',
    count: 1,
    entry: null,
    country: null,
    ...overrides,
  };
}

const CHAPTERS = [
  { id: 'dating', kind: 'dating', title: null, startedOn: '2025-11-18' },
  { id: 'friends', kind: 'friendship', title: null, startedOn: '2024-03-01' },
];

describe('celebratedDate', () => {
  it('is the chapter start for a mesversário and a chapter anniversary', () => {
    const entry = { table: 'chapter' as const, id: 'dating', title: null, kind: 'dating' };
    expect(celebratedDate(celebration({ entry }), { chapters: CHAPTERS })).toEqual({
      date: '2025-11-18',
    });
    expect(
      celebratedDate(celebration({ type: 'anniversary', entry }), { chapters: CHAPTERS }),
    ).toEqual({ date: '2025-11-18' });
  });

  it('is the first chapter start for a day count', () => {
    expect(celebratedDate(celebration({ type: 'days' }), { chapters: CHAPTERS })).toEqual({
      date: '2024-03-01',
    });
  });

  it("is the day of the year for the couple's day", () => {
    expect(
      celebratedDate(celebration({ type: 'couplesDay', date: '2027-06-12' }), {
        chapters: CHAPTERS,
      }),
    ).toEqual({ monthDay: '06-12' });
  });

  it('is null for a moment or milestone, which has its own photo', () => {
    const entry = { table: 'moment' as const, id: 'm', title: 'Trip', kind: null };
    expect(
      celebratedDate(celebration({ type: 'onThisDay', entry }), { chapters: CHAPTERS }),
    ).toBeNull();
  });
});

describe('nearestPhoto', () => {
  const target = { date: '2025-11-18' };

  it('prefers a photo from the celebrated day', () => {
    const photos = [photo('near', '2025-11-20'), photo('same', '2025-11-18')];
    expect(nearestPhoto(target, photos, 'k', DAY)).toBe('same');
  });

  it('takes the nearest photo when none is from that day', () => {
    const photos = [photo('far', '2025-11-30'), photo('near', '2025-11-14')];
    expect(nearestPhoto(target, photos, 'k', DAY)).toBe('near');
  });

  it('counts a trip that covers the day as that day', () => {
    const photos = [photo('trip', '2025-11-15', '2025-11-22'), photo('near', '2025-11-17')];
    expect(nearestPhoto(target, photos, 'k', DAY)).toBe('trip');
  });

  it('accepts 15 days and refuses 16', () => {
    expect(nearestPhoto(target, [photo('edge', '2025-12-03')], 'k', DAY)).toBe('edge');
    expect(nearestPhoto(target, [photo('out', '2025-12-04')], 'k', DAY)).toBeNull();
    expect(nearestPhoto(target, [], 'k', DAY)).toBeNull();
  });

  it('picks among equally close photos the same way all day, in any order', () => {
    const photos = ['a', 'b', 'c', 'd'].map((id) => photo(id, '2025-11-18'));
    const pick = nearestPhoto(target, photos, 'k', DAY);
    expect(pick).not.toBeNull();
    expect(nearestPhoto(target, [...photos].reverse(), 'k', DAY)).toBe(pick);
    const days = ['2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21', '2026-12-22'];
    const picks = new Set(days.map((day) => nearestPhoto(target, photos, 'k', day)));
    expect(picks.size).toBeGreaterThan(1);
  });

  it("finds the couple's day in any year, across the new year", () => {
    expect(nearestPhoto({ monthDay: '06-12' }, [photo('past', '2023-06-10')], 'k', DAY)).toBe(
      'past',
    );
    expect(nearestPhoto({ monthDay: '01-02' }, [photo('dec', '2024-12-25')], 'k', DAY)).toBe('dec');
    expect(nearestPhoto({ monthDay: '06-12' }, [photo('no', '2023-08-01')], 'k', DAY)).toBeNull();
  });
});
