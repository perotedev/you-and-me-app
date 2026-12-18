import { describe, expect, it } from 'vitest';

import {
  earliestPhotoDay,
  matchesName,
  matchingMilestoneKinds,
  photoDay,
  suggestDestinations,
} from './suggest';
import { chapterFor } from './timeline';

const moment = (
  id: string,
  happenedOn: string,
  endedOn: string | null = null,
  createdAt = '2025-01-01T00:00:00Z',
) => ({ id, happenedOn, endedOn, createdAt });
const milestone = (id: string, happenedOn: string, createdAt = '2025-01-01T00:00:00Z') => ({
  id,
  happenedOn,
  createdAt,
});
const ids = (
  entries: (
    { kind: 'moment'; moment: { id: string } } | { kind: 'milestone'; milestone: { id: string } }
  )[],
) =>
  entries.map((entry) =>
    entry.kind === 'moment' ? `moment:${entry.moment.id}` : `milestone:${entry.milestone.id}`,
  );

describe('photoDay', () => {
  it('reads the local day of a taken-at time', () => {
    const local = new Date(2024, 2, 10, 23, 30);
    expect(photoDay(local.toISOString())).toBe('2024-03-10');
  });

  it.each([null, undefined, '', 'not a date'])('is null for %j', (value) => {
    expect(photoDay(value)).toBeNull();
  });
});

describe('earliestPhotoDay', () => {
  it('picks the earliest known day', () => {
    expect(earliestPhotoDay(['2024-03-12', null, '2024-03-10'])).toBe('2024-03-10');
  });

  it('is null without dates', () => {
    expect(earliestPhotoDay([null, null])).toBeNull();
    expect(earliestPhotoDay([])).toBeNull();
  });
});

describe('suggestDestinations', () => {
  const moments = [
    moment('picnic', '2024-03-10'),
    moment('beach', '2024-04-01', '2024-04-05'),
    moment('dinner', '2024-05-01'),
  ];
  const milestones = [milestone('proposal', '2024-04-03'), milestone('wedding', '2019-09-07')];

  it('suggests a moment on the photos day', () => {
    expect(ids(suggestDestinations(['2024-03-10'], moments, milestones))).toEqual([
      'moment:picnic',
    ]);
  });

  it('matches any day of a period and a milestone on the same day', () => {
    expect(ids(suggestDestinations(['2024-04-03', '2024-04-03'], moments, milestones))).toEqual([
      'milestone:proposal',
      'moment:beach',
    ]);
  });

  it('puts entries matching more photos first', () => {
    const days = ['2024-04-02', '2024-04-04', '2024-04-03'];
    expect(ids(suggestDestinations(days, moments, milestones))).toEqual([
      'moment:beach',
      'milestone:proposal',
    ]);
  });

  it('breaks ties by the newest entry and keeps at most the limit', () => {
    const many = [
      moment('a', '2024-01-01'),
      moment('b', '2024-01-01', null, '2025-02-01T00:00:00Z'),
    ];
    const extra = [moment('c', '2023-12-31', '2024-01-02')];
    expect(ids(suggestDestinations(['2024-01-01'], [...many, ...extra], [], 2))).toEqual([
      'moment:b',
      'moment:a',
    ]);
  });

  it('suggests nothing for undated photos or no match', () => {
    expect(suggestDestinations([null, null], moments, milestones)).toEqual([]);
    expect(suggestDestinations(['2010-01-01'], moments, milestones)).toEqual([]);
  });
});

describe('matchesName', () => {
  it.each([
    ['wed', 'Wedding', true],
    ['WED', 'wedding', true],
    ['cafe', 'Café da manhã', true],
    ['manha', 'Café da manhã', true],
    ['  ', 'Anything', true],
    ['beach', 'Wedding', false],
  ])('%j in %j → %s', (query, name, expected) => {
    expect(matchesName(query, name)).toBe(expected);
  });
});

describe('chapterFor', () => {
  const chapters = [
    { id: 'married', startedOn: '2018-02-14' },
    { id: 'dating', startedOn: '2015-06-01' },
  ];

  it('is the last chapter started on or before the date', () => {
    expect(chapterFor(chapters, '2018-02-13')?.id).toBe('dating');
    expect(chapterFor(chapters, '2018-02-14')?.id).toBe('married');
    expect(chapterFor(chapters, '2024-01-01')?.id).toBe('married');
  });

  it('is null before the first chapter or without chapters', () => {
    expect(chapterFor(chapters, '2015-05-31')).toBeNull();
    expect(chapterFor([], '2020-01-01')).toBeNull();
  });
});

describe('matchingMilestoneKinds', () => {
  const kinds = ['first_date', 'wedding', 'proposal', 'custom'] as const;
  const names: Record<(typeof kinds)[number], string> = {
    first_date: 'Primeiro encontro',
    wedding: 'Casamento',
    proposal: 'Pedido de casamento',
    custom: 'Outro',
  };
  const match = (query: string) => matchingMilestoneKinds(query, kinds, (kind) => names[kind]);

  it('finds kinds whose name contains the query, ignoring case and accents', () => {
    expect(match('CASAMENTO')).toEqual(['wedding', 'proposal']);
    expect(match('encontro')).toEqual(['first_date']);
  });

  it('finds a kind whose whole name is inside the query', () => {
    expect(match('nosso casamento em 2019')).toEqual(['wedding']);
  });

  it('ignores accents in the names', () => {
    expect(
      matchingMilestoneKinds('mudanca', ['moved_in'] as const, () => 'Mudança para casa'),
    ).toEqual(['moved_in']);
  });

  it('never returns custom, and nothing for short or unrelated queries', () => {
    expect(match('outro')).toEqual([]);
    expect(match('ca')).toEqual([]);
    expect(match('praia')).toEqual([]);
  });
});
