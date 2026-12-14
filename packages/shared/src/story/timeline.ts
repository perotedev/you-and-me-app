/**
 * Turns a couple's chapters, milestones and moments into their timeline. A chapter lasts
 * until the day before the next one starts (no end date is stored), the latest chapter
 * that has started is the current one, and each milestone or moment belongs to the chapter
 * covering its date (a moment over a period, by its start date).
 */

export interface TimelineChapter {
  startedOn: string;
}

export interface TimelineMilestone {
  happenedOn: string;
  /** Orders milestones on the same date; earlier first. */
  createdAt: string;
}

/** A moment on the timeline: placed by its date (the start date of a period). */
export type TimelineMoment = TimelineMilestone;

/** One item of a group, as the timeline shows it. */
export type StoryEntry<M, T> = { kind: 'milestone'; milestone: M } | { kind: 'moment'; moment: T };

export interface StoryChapter<C, M, T = never> {
  chapter: C;
  /** Last day of the chapter, or null while no later chapter exists. */
  endsOn: string | null;
  isCurrent: boolean;
  /** The chapter's milestones, oldest first. */
  milestones: M[];
  /** Milestones and moments, newest first; on the same date, milestones first. */
  entries: StoryEntry<M, T>[];
}

export interface Story<C, M, T = never> {
  /** Milestones dated before the first chapter (all of them when there is no chapter). */
  before: M[];
  /** Milestones and moments dated before the first chapter, ordered as chapter entries. */
  beforeEntries: StoryEntry<M, T>[];
  /** Chapters oldest first (the derived ends depend on this order). */
  chapters: StoryChapter<C, M, T>[];
  current: C | null;
}

/** The calendar day before a `YYYY-MM-DD` date. */
export function dayBefore(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(year, month - 1, day - 1)).toISOString().slice(0, 10);
}

const entryDate = <M extends TimelineMilestone, T extends TimelineMoment>(
  entry: StoryEntry<M, T>,
): TimelineMilestone => (entry.kind === 'milestone' ? entry.milestone : entry.moment);

/** Newest date first; on the same date milestones first; then newest created first. */
function compareEntries<M extends TimelineMilestone, T extends TimelineMoment>(
  a: StoryEntry<M, T>,
  b: StoryEntry<M, T>,
): number {
  const left = entryDate(a);
  const right = entryDate(b);
  return (
    right.happenedOn.localeCompare(left.happenedOn) ||
    (a.kind === b.kind ? 0 : a.kind === 'milestone' ? -1 : 1) ||
    right.createdAt.localeCompare(left.createdAt)
  );
}

export function buildStory<
  C extends TimelineChapter,
  M extends TimelineMilestone,
  T extends TimelineMoment = never,
>(
  chapters: readonly C[],
  milestones: readonly M[],
  today: string,
  moments: readonly T[] = [],
): Story<C, M, T> {
  const ordered = [...chapters].sort((a, b) => a.startedOn.localeCompare(b.startedOn));
  const sortedMilestones = [...milestones].sort(
    (a, b) => a.happenedOn.localeCompare(b.happenedOn) || a.createdAt.localeCompare(b.createdAt),
  );

  // Latest chapter that has started; one dated after today (allowed by a day of time-zone
  // tolerance) waits its turn.
  let currentIndex = -1;
  ordered.forEach((chapter, index) => {
    if (chapter.startedOn <= today) currentIndex = index;
  });

  const story: Story<C, M, T> = {
    before: [],
    beforeEntries: [],
    chapters: ordered.map((chapter, index) => {
      const next = ordered[index + 1];
      return {
        chapter,
        endsOn: next ? dayBefore(next.startedOn) : null,
        isCurrent: index === currentIndex,
        milestones: [],
        entries: [],
      };
    }),
    current: currentIndex >= 0 ? (ordered[currentIndex] ?? null) : null,
  };

  // The last chapter that started on or before the date.
  const ownerOf = (date: string): StoryChapter<C, M, T> | undefined => {
    let owner: StoryChapter<C, M, T> | undefined;
    for (const entry of story.chapters) {
      if (entry.chapter.startedOn <= date) owner = entry;
      else break;
    }
    return owner;
  };

  for (const milestone of sortedMilestones) {
    const owner = ownerOf(milestone.happenedOn);
    (owner ? owner.milestones : story.before).push(milestone);
    (owner ? owner.entries : story.beforeEntries).push({ kind: 'milestone', milestone });
  }
  for (const moment of moments) {
    const owner = ownerOf(moment.happenedOn);
    (owner ? owner.entries : story.beforeEntries).push({ kind: 'moment', moment });
  }

  for (const group of story.chapters) group.entries.sort(compareEntries);
  story.beforeEntries.sort(compareEntries);

  return story;
}

/**
 * The chapter an entry dated `date` belongs to: the last one started on or before it, by
 * the same rule as `buildStory`; null before the first chapter.
 */
export function chapterFor<C extends TimelineChapter>(
  chapters: readonly C[],
  date: string,
): C | null {
  let owner: C | null = null;
  for (const chapter of chapters) {
    if (chapter.startedOn <= date && (!owner || chapter.startedOn > owner.startedOn)) {
      owner = chapter;
    }
  }
  return owner;
}
