/**
 * Turns a couple's chapters and milestones into their timeline. A chapter lasts until the
 * day before the next one starts (no end date is stored), the latest chapter that has
 * started is the current one, and each milestone belongs to the chapter covering its date.
 */

export interface TimelineChapter {
  startedOn: string;
}

export interface TimelineMilestone {
  happenedOn: string;
  /** Orders milestones on the same date; earlier first. */
  createdAt: string;
}

export interface StoryChapter<C, M> {
  chapter: C;
  /** Last day of the chapter, or null while no later chapter exists. */
  endsOn: string | null;
  isCurrent: boolean;
  milestones: M[];
}

export interface Story<C, M> {
  /** Milestones dated before the first chapter (all of them when there is no chapter). */
  before: M[];
  chapters: StoryChapter<C, M>[];
  current: C | null;
}

/** The calendar day before a `YYYY-MM-DD` date. */
export function dayBefore(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(year, month - 1, day - 1)).toISOString().slice(0, 10);
}

export function buildStory<C extends TimelineChapter, M extends TimelineMilestone>(
  chapters: readonly C[],
  milestones: readonly M[],
  today: string,
): Story<C, M> {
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

  const story: Story<C, M> = {
    before: [],
    chapters: ordered.map((chapter, index) => {
      const next = ordered[index + 1];
      return {
        chapter,
        endsOn: next ? dayBefore(next.startedOn) : null,
        isCurrent: index === currentIndex,
        milestones: [],
      };
    }),
    current: currentIndex >= 0 ? (ordered[currentIndex] ?? null) : null,
  };

  for (const milestone of sortedMilestones) {
    // The last chapter that started on or before the milestone's date.
    let owner: StoryChapter<C, M> | undefined;
    for (const entry of story.chapters) {
      if (entry.chapter.startedOn <= milestone.happenedOn) owner = entry;
      else break;
    }
    (owner ? owner.milestones : story.before).push(milestone);
  }

  return story;
}
