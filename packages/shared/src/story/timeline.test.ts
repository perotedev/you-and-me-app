import { describe, expect, it } from 'vitest';

import { buildStory, dayBefore } from './timeline';

const chapter = (id: string, startedOn: string) => ({ id, startedOn });
const milestone = (id: string, happenedOn: string, createdAt = '2025-01-01T00:00:00Z') => ({
  id,
  happenedOn,
  createdAt,
});
const moment = (id: string, happenedOn: string, createdAt = '2025-01-01T00:00:00Z') => ({
  id,
  happenedOn,
  createdAt,
  endedOn: null as string | null,
});
const ids = (items: { id: string }[] = []) => items.map((item) => item.id);
/** Entries as `kind:id`, in order. */
const entryIds = (
  entries: (
    { kind: 'milestone'; milestone: { id: string } } | { kind: 'moment'; moment: { id: string } }
  )[] = [],
) =>
  entries.map((entry) =>
    entry.kind === 'milestone' ? `milestone:${entry.milestone.id}` : `moment:${entry.moment.id}`,
  );

describe('dayBefore', () => {
  it.each([
    ['2024-12-24', '2024-12-23'],
    ['2024-03-01', '2024-02-29'],
    ['2023-03-01', '2023-02-28'],
    ['2025-01-01', '2024-12-31'],
  ])('%s → %s', (date, expected) => {
    expect(dayBefore(date)).toBe(expected);
  });
});

describe('buildStory', () => {
  const today = '2026-12-13';

  it('orders chapters, ends each the day before the next and marks the latest as current', () => {
    const story = buildStory(
      [
        chapter('engaged', '2024-12-24'),
        chapter('dating', '2021-03-10'),
        chapter('living', '2023-05-01'),
      ],
      [],
      today,
    );
    expect(
      story.chapters.map((entry) => [entry.chapter.id, entry.endsOn, entry.isCurrent]),
    ).toEqual([
      ['dating', '2023-04-30', false],
      ['living', '2024-12-23', false],
      ['engaged', null, true],
    ]);
    expect(story.current?.id).toBe('engaged');
  });

  it('puts milestones in the chapter covering their date, in date then creation order', () => {
    const story = buildStory(
      [chapter('dating', '2021-03-10'), chapter('engaged', '2024-12-24')],
      [
        milestone('proposal', '2024-12-24'),
        milestone('trip-b', '2022-07-02', '2025-02-01T00:00:00Z'),
        milestone('trip-a', '2022-07-02', '2025-01-01T00:00:00Z'),
        milestone('first-date', '2021-02-20'),
      ],
      today,
    );
    expect(ids(story.before)).toEqual(['first-date']);
    expect(ids(story.chapters[0]?.milestones)).toEqual(['trip-a', 'trip-b']);
    expect(ids(story.chapters[1]?.milestones)).toEqual(['proposal']);
  });

  it('regroups milestones when a chapter moves', () => {
    const milestones = [milestone('proposal', '2024-12-24')];
    const moved = buildStory(
      [chapter('dating', '2021-03-10'), chapter('engaged', '2024-12-25')],
      milestones,
      today,
    );
    expect(ids(moved.chapters[0]?.milestones)).toEqual(['proposal']);
    expect(moved.chapters[1]?.milestones).toEqual([]);
  });

  it('keeps a chapter that starts after today waiting, with the previous one current', () => {
    const story = buildStory(
      [chapter('dating', '2021-03-10'), chapter('married', '2026-12-14')],
      [],
      today,
    );
    expect(story.current?.id).toBe('dating');
    expect(story.chapters[0]?.endsOn).toBe('2026-12-13');
  });

  it('handles an empty story: no current chapter and every milestone before', () => {
    const story = buildStory([], [milestone('kiss', '2021-03-12')], today);
    expect(story.chapters).toEqual([]);
    expect(story.current).toBeNull();
    expect(ids(story.before)).toEqual(['kiss']);
  });

  it('does not change its inputs', () => {
    const chapters = [chapter('b', '2024-01-01'), chapter('a', '2020-01-01')];
    buildStory(chapters, [], today);
    expect(ids(chapters)).toEqual(['b', 'a']);
  });
});

describe('buildStory entries', () => {
  const today = '2026-12-13';
  const chapters = [chapter('dating', '2021-03-10'), chapter('engaged', '2024-12-24')];

  it('puts a moment in the chapter covering its date, newest first', () => {
    const story = buildStory(chapters, [milestone('trip', '2022-07-02')], today, [
      moment('beach', '2023-01-15'),
      moment('party', '2025-05-01'),
      moment('picnic', '2021-04-01'),
    ]);
    expect(entryIds(story.chapters[0]?.entries)).toEqual([
      'moment:beach',
      'milestone:trip',
      'moment:picnic',
    ]);
    expect(entryIds(story.chapters[1]?.entries)).toEqual(['moment:party']);
  });

  it('places a period across chapters by its start date', () => {
    const trip = { ...moment('long-trip', '2024-12-20'), endedOn: '2025-01-05' };
    const story = buildStory(chapters, [], today, [trip]);
    expect(entryIds(story.chapters[0]?.entries)).toEqual(['moment:long-trip']);
    expect(story.chapters[1]?.entries).toEqual([]);
  });

  it('keeps entries before the first chapter apart, in the same order', () => {
    const story = buildStory(chapters, [milestone('first-date', '2021-02-20')], today, [
      moment('met', '2020-11-01'),
      moment('coffee', '2021-02-25'),
    ]);
    expect(entryIds(story.beforeEntries)).toEqual([
      'moment:coffee',
      'milestone:first-date',
      'moment:met',
    ]);
    expect(ids(story.before)).toEqual(['first-date']);
  });

  it('puts every entry before when there are no chapters', () => {
    const story = buildStory([], [milestone('kiss', '2021-03-12')], today, [
      moment('walk', '2021-03-13'),
    ]);
    expect(story.chapters).toEqual([]);
    expect(entryIds(story.beforeEntries)).toEqual(['moment:walk', 'milestone:kiss']);
  });

  it('orders the same date: milestones first, then newest created first within a kind', () => {
    const date = '2022-07-02';
    const story = buildStory(
      chapters,
      [
        milestone('m-old', date, '2025-01-01T00:00:00Z'),
        milestone('m-new', date, '2025-03-01T00:00:00Z'),
      ],
      today,
      [
        moment('p-old', date, '2025-01-01T00:00:00Z'),
        moment('p-new', date, '2025-02-01T00:00:00Z'),
      ],
    );
    expect(entryIds(story.chapters[0]?.entries)).toEqual([
      'milestone:m-new',
      'milestone:m-old',
      'moment:p-new',
      'moment:p-old',
    ]);
    // The milestones list keeps its oldest-first order.
    expect(ids(story.chapters[0]?.milestones)).toEqual(['m-old', 'm-new']);
  });

  it('regroups moments when a chapter moves', () => {
    const moments = [moment('dinner', '2024-12-24')];
    expect(entryIds(buildStory(chapters, [], today, moments).chapters[1]?.entries)).toEqual([
      'moment:dinner',
    ]);
    const moved = buildStory(
      [chapter('dating', '2021-03-10'), chapter('engaged', '2024-12-25')],
      [],
      today,
      moments,
    );
    expect(entryIds(moved.chapters[0]?.entries)).toEqual(['moment:dinner']);
    expect(moved.chapters[1]?.entries).toEqual([]);
  });

  it('gives empty entries without moments, and leaves the moments list unchanged', () => {
    expect(buildStory(chapters, [], today).chapters[0]?.entries).toEqual([]);
    const moments = [moment('b', '2024-01-01'), moment('a', '2022-01-01')];
    buildStory(chapters, [], today, moments);
    expect(ids(moments)).toEqual(['b', 'a']);
  });
});
