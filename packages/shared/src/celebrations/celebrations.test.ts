import { describe, expect, it } from 'vitest';

import {
  addDays,
  type CelebrationInput,
  celebrationsOn,
  isRoundDayCount,
  twelveMonthsFrom,
  upcomingCelebrations,
} from './celebrations';

function input(overrides: Partial<CelebrationInput> = {}): CelebrationInput {
  return {
    chapters: [],
    milestones: [],
    moments: [],
    monthiversary: true,
    country: 'US',
    locale: 'en',
    ...overrides,
  };
}

const types = (date: string, data: CelebrationInput) =>
  celebrationsOn(date, data).map((c) => `${c.type}:${c.count ?? '-'}`);

describe('anniversaries', () => {
  const data = input({
    milestones: [{ id: 'w', kind: 'wedding', title: null, happenedOn: '2018-02-14' }],
    chapters: [{ id: 'e', kind: 'engaged', title: null, startedOn: '2024-03-12' }],
  });

  it('celebrates a milestone with its years', () => {
    const [wedding] = celebrationsOn('2026-02-14', data).filter((c) => c.type === 'anniversary');
    expect(wedding).toMatchObject({
      count: 8,
      entry: { table: 'milestone', id: 'w', kind: 'wedding', title: null },
      key: 'anniversary:milestone:w:2026-02-14',
    });
  });

  it('celebrates the start of a chapter', () => {
    expect(types('2026-03-12', data)).toEqual(['anniversary:2']);
  });

  it('does not celebrate in the year it happened', () => {
    expect(types('2024-03-12', data)).toEqual([]);
  });

  it('moves 29 February to 28 February in other years', () => {
    const leap = input({
      milestones: [{ id: 'l', kind: 'custom', title: 'Leap', happenedOn: '2024-02-29' }],
    });
    expect(types('2025-02-28', leap)).toEqual(['anniversary:1']);
    expect(types('2028-02-28', leap)).toEqual([]);
    expect(types('2028-02-29', leap)).toEqual(['anniversary:4']);
  });
});

describe('mesversário', () => {
  const dating = (startedOn: string, monthiversary = true) =>
    input({ chapters: [{ id: 'd', kind: 'dating', title: null, startedOn }], monthiversary });

  it('counts whole months from the dating chapter', () => {
    expect(types('2025-03-10', dating('2024-01-10'))).toEqual(['monthiversary:14']);
  });

  it('falls on the last day of a shorter month', () => {
    expect(types('2025-02-28', dating('2025-01-31'))).toEqual(['monthiversary:1']);
    expect(types('2025-04-30', dating('2025-01-31'))).toEqual(['monthiversary:3']);
  });

  it('gives way to the yearly anniversary', () => {
    expect(types('2025-01-10', dating('2024-01-10'))).toEqual(['anniversary:1']);
  });

  it('is left out when turned off or without a dating chapter', () => {
    expect(types('2025-03-10', dating('2024-01-10', false))).toEqual([]);
    const engaged = input({
      chapters: [{ id: 'e', kind: 'engaged', title: null, startedOn: '2024-01-10' }],
    });
    expect(types('2025-03-10', engaged)).toEqual([]);
  });
});

describe('round day counts', () => {
  it('celebrates every 100 days up to 1,000, then every 1,000', () => {
    expect([100, 500, 1000, 2000, 3000].every(isRoundDayCount)).toBe(true);
    expect([0, 50, 1100, 1500, 2100].some(isRoundDayCount)).toBe(false);
  });

  it('counts from the earliest chapter', () => {
    const data = input({
      chapters: [
        { id: 'e', kind: 'engaged', title: null, startedOn: '2024-06-01' },
        { id: 'f', kind: 'friendship', title: null, startedOn: '2024-01-01' },
      ],
    });
    expect(types(addDays('2024-01-01', 100), data)).toEqual(['days:100']);
    expect(types(addDays('2024-01-01', 1000), data)).toEqual(['days:1000']);
    expect(types(addDays('2024-01-01', 1100), data)).toEqual([]);
  });
});

describe('on this day', () => {
  const data = input({
    moments: [{ id: 'b', title: 'Beach week', happenedOn: '2025-04-01' }],
    milestones: [{ id: 'k', kind: 'first_kiss', title: null, happenedOn: '2023-04-01' }],
  });

  it('lists moments of earlier years and shows milestones once, as anniversaries', () => {
    expect(types('2026-04-01', data)).toEqual(['anniversary:3', 'onThisDay:1']);
  });

  it('is left out of upcoming dates unless asked for', () => {
    expect(upcomingCelebrations('2026-03-30', '2026-04-02', data).map((c) => c.type)).toEqual([
      'anniversary',
    ]);
    expect(
      upcomingCelebrations('2026-03-30', '2026-04-02', data, { onThisDay: true }).map(
        (c) => c.type,
      ),
    ).toEqual(['anniversary', 'onThisDay']);
  });
});

describe("couple's day", () => {
  it('is 12 June in Brazil', () => {
    expect(types('2026-06-12', input({ country: 'BR' }))).toEqual(['couplesDay:-']);
    expect(types('2026-02-14', input({ country: 'BR' }))).toEqual([]);
  });

  it('is 14 February in Spain and the United States', () => {
    expect(types('2026-02-14', input({ country: 'ES' }))).toEqual(['couplesDay:-']);
    expect(types('2026-02-14', input({ country: 'US' }))).toEqual(['couplesDay:-']);
  });

  it('follows the language without a country', () => {
    expect(types('2026-06-12', input({ country: null, locale: 'pt-BR' }))).toEqual([
      'couplesDay:-',
    ]);
    expect(types('2026-02-14', input({ country: null, locale: 'es' }))).toEqual(['couplesDay:-']);
    expect(celebrationsOn('2026-02-14', input({ country: null, locale: 'es' }))[0]?.country).toBe(
      null,
    );
  });
});

describe('order and ranges', () => {
  it("orders the couple's day, milestones, chapters, mesversário, days, on this day", () => {
    const data = input({
      country: 'US',
      chapters: [{ id: 'd', kind: 'dating', title: null, startedOn: '2023-02-14' }],
      milestones: [{ id: 'w', kind: 'wedding', title: null, happenedOn: '2024-02-14' }],
      moments: [{ id: 'm', title: 'Dinner', happenedOn: '2025-02-14' }],
    });
    expect(celebrationsOn('2026-02-14', data).map((c) => c.entry?.table ?? c.type)).toEqual([
      'couplesDay',
      'milestone',
      'chapter',
      'moment',
    ]);
  });

  it('walks the days in order', () => {
    const data = input({
      chapters: [{ id: 'd', kind: 'dating', title: null, startedOn: '2024-01-10' }],
    });
    expect(upcomingCelebrations('2026-01-01', '2026-03-31', data).map((c) => c.date)).toEqual([
      '2026-01-10',
      '2026-02-10',
      '2026-02-14',
      '2026-03-10',
      '2026-03-20', // 800 days
    ]);
  });

  it('computes twelve months ahead', () => {
    expect(twelveMonthsFrom('2026-01-01')).toBe('2026-12-31');
    expect(twelveMonthsFrom('2024-02-29')).toBe('2025-02-27');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
});
