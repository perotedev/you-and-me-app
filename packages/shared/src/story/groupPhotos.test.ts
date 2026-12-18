import { describe, expect, it } from 'vitest';

import { distanceKm, groupPhotos, joinWithPrevious, type GroupablePhoto } from './groupPhotos';

const SAO_PAULO = { latitude: -23.5505, longitude: -46.6333 };
const SANTOS = { latitude: -23.9608, longitude: -46.3336 };
const PAULISTA = { latitude: -23.5614, longitude: -46.6559 };

/** A photo taken at a local time (month is 1-based). */
const photo = (
  key: string,
  [year, month, day, hour = 12, minute = 0]: [number, number, number, number?, number?],
  location: GroupablePhoto['location'] = null,
): GroupablePhoto => ({
  key,
  takenAt: new Date(year, month - 1, day, hour, minute).toISOString(),
  location,
});
const undated = (key: string): GroupablePhoto => ({ key, takenAt: null, location: null });
const shape = (photos: GroupablePhoto[]) =>
  groupPhotos(photos).map((group) => [group.firstDay, group.lastDay, group.keys]);

describe('distanceKm', () => {
  it('measures São Paulo to Santos at about 55 km', () => {
    expect(distanceKm(SAO_PAULO, SANTOS)).toBeGreaterThan(50);
    expect(distanceKm(SAO_PAULO, SANTOS)).toBeLessThan(60);
  });
});

describe('groupPhotos', () => {
  it('groups by day, oldest first', () => {
    expect(
      shape([
        photo('d', [2024, 3, 12, 9]),
        photo('a', [2024, 3, 10, 9]),
        photo('b', [2024, 3, 10, 15]),
        photo('e', [2024, 3, 12, 20]),
        photo('c', [2024, 3, 10, 18]),
      ]),
    ).toEqual([
      ['2024-03-10', '2024-03-10', ['a', 'b', 'c']],
      ['2024-03-12', '2024-03-12', ['d', 'e']],
    ]);
  });

  it('splits a day when photos are more than 50 km apart', () => {
    expect(
      shape([
        photo('a', [2024, 5, 1, 9], SAO_PAULO),
        photo('b', [2024, 5, 1, 10], PAULISTA),
        photo('c', [2024, 5, 1, 15], SANTOS),
        photo('d', [2024, 5, 1, 16], SANTOS),
      ]),
    ).toEqual([
      ['2024-05-01', '2024-05-01', ['a', 'b']],
      ['2024-05-01', '2024-05-01', ['c', 'd']],
    ]);
  });

  it('compares with the last located photo, skipping photos without a location', () => {
    expect(
      shape([
        photo('a', [2024, 5, 1, 9], SAO_PAULO),
        photo('b', [2024, 5, 1, 12]),
        photo('c', [2024, 5, 1, 15], SANTOS),
      ]),
    ).toEqual([
      ['2024-05-01', '2024-05-01', ['a', 'b']],
      ['2024-05-01', '2024-05-01', ['c']],
    ]);
  });

  it('keeps one group for a day without locations', () => {
    expect(
      groupPhotos([
        photo('a', [2024, 5, 1, 8]),
        photo('b', [2024, 5, 1, 12]),
        photo('c', [2024, 5, 1, 18]),
        photo('d', [2024, 5, 1, 22]),
      ]),
    ).toHaveLength(1);
  });

  it('puts photos without a date in one last group', () => {
    expect(
      shape([undated('x'), photo('a', [2024, 3, 10]), photo('b', [2024, 3, 10]), undated('y')]),
    ).toEqual([
      ['2024-03-10', '2024-03-10', ['a', 'b']],
      [null, null, ['x', 'y']],
    ]);
  });

  it('splits at local midnight', () => {
    expect(
      shape([photo('a', [2024, 3, 10, 23, 59]), photo('b', [2024, 3, 11, 0, 1])]).map(
        ([day]) => day,
      ),
    ).toEqual(['2024-03-10', '2024-03-11']);
  });

  it('orders photos taken at the same time by key', () => {
    expect(shape([photo('b', [2024, 3, 10]), photo('a', [2024, 3, 10])])[0]?.[2]).toEqual([
      'a',
      'b',
    ]);
  });

  it('uses the first photo key as the group id', () => {
    const groups = groupPhotos([photo('b', [2024, 3, 10, 9]), photo('a', [2024, 3, 10, 8])]);
    expect(groups[0]?.id).toBe('a');
  });

  it('returns nothing for no photos', () => {
    expect(groupPhotos([])).toEqual([]);
  });
});

describe('joinWithPrevious', () => {
  const groups = groupPhotos([
    photo('a', [2024, 4, 1]),
    photo('b', [2024, 4, 2]),
    photo('c', [2024, 4, 3]),
    undated('x'),
  ]);

  it('joins a trip into one period', () => {
    const joined = joinWithPrevious(joinWithPrevious(groups, 'b'), 'c');
    expect(joined.map((group) => [group.firstDay, group.lastDay, group.keys])).toEqual([
      ['2024-04-01', '2024-04-03', ['a', 'b', 'c']],
      [null, null, ['x']],
    ]);
  });

  it('keeps the days when joining the "No date" group', () => {
    const joined = joinWithPrevious(groups, 'x');
    expect(joined.at(-1)).toEqual({
      id: 'c',
      keys: ['c', 'x'],
      firstDay: '2024-04-03',
      lastDay: '2024-04-03',
    });
  });

  it('changes nothing for the first group or an unknown id', () => {
    expect(joinWithPrevious(groups, 'a')).toEqual(groups);
    expect(joinWithPrevious(groups, 'zzz')).toEqual(groups);
  });
});
