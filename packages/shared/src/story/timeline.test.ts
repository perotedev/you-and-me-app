import { describe, expect, it } from 'vitest';

import { buildStory, dayBefore } from './timeline';

const chapter = (id: string, startedOn: string) => ({ id, startedOn });
const milestone = (id: string, happenedOn: string, createdAt = '2025-01-01T00:00:00Z') => ({
  id,
  happenedOn,
  createdAt,
});
const ids = (items: { id: string }[] = []) => items.map((item) => item.id);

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
