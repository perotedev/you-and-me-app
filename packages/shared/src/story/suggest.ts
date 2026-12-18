import { localToday } from '../couple/schemas';

import type { StoryEntry, TimelineMilestone, TimelineMoment } from './timeline';

/**
 * Where picked photos could go: the moments and milestones whose date matches the days the
 * photos were taken. Used by the quick add on the device; nothing here leaves the device.
 */

export interface SuggestibleMoment extends TimelineMoment {
  /** Last day of a period, or null for a single day. */
  endedOn: string | null;
}

/** The local `YYYY-MM-DD` day a photo was taken, or null when its date is unknown. */
export function photoDay(takenAt: string | null | undefined): string | null {
  if (!takenAt) return null;
  const date = new Date(takenAt);
  return Number.isNaN(date.getTime()) ? null : localToday(date);
}

/** The earliest of the photos' days: the starting date of a new entry; null when none. */
export function earliestPhotoDay(days: readonly (string | null)[]): string | null {
  let earliest: string | null = null;
  for (const day of days) {
    if (day && (!earliest || day < earliest)) earliest = day;
  }
  return earliest;
}

/**
 * Up to `limit` moments and milestones matching at least one photo day: a milestone on that
 * day, or a moment whose date or period includes it. Entries matching more photos come
 * first, then the newest.
 */
export function suggestDestinations<M extends TimelineMilestone, T extends SuggestibleMoment>(
  days: readonly (string | null)[],
  moments: readonly T[],
  milestones: readonly M[],
  limit = 3,
): StoryEntry<M, T>[] {
  const known = days.filter((day): day is string => day !== null);
  if (known.length === 0) return [];

  const scored: { entry: StoryEntry<M, T>; score: number; date: string; createdAt: string }[] = [];
  for (const moment of moments) {
    const end = moment.endedOn ?? moment.happenedOn;
    const score = known.filter((day) => day >= moment.happenedOn && day <= end).length;
    if (score > 0) {
      scored.push({
        entry: { kind: 'moment', moment },
        score,
        date: moment.happenedOn,
        createdAt: moment.createdAt,
      });
    }
  }
  for (const milestone of milestones) {
    const score = known.filter((day) => day === milestone.happenedOn).length;
    if (score > 0) {
      scored.push({
        entry: { kind: 'milestone', milestone },
        score,
        date: milestone.happenedOn,
        createdAt: milestone.createdAt,
      });
    }
  }

  return scored
    .sort(
      (a, b) =>
        b.score - a.score || b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
    )
    .slice(0, limit)
    .map((item) => item.entry);
}

/** Lower case without accents, for searching names. */
function folded(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

/** True when `name` contains `query`, ignoring case and accents; an empty query matches all. */
export function matchesName(query: string, name: string): boolean {
  const needle = folded(query.trim());
  return needle === '' || folded(name).includes(needle);
}

/** Shortest query that is compared with milestone kind names. */
export const KIND_QUERY_MIN_LENGTH = 3;

/**
 * The listed milestone kinds (not `custom`) whose translated name matches a search: the
 * name contains the query, or the query contains the name ("our wedding" finds "Wedding"),
 * ignoring case and accents. Short queries match none, to avoid noise.
 */
export function matchingMilestoneKinds<K extends string>(
  query: string,
  kinds: readonly K[],
  nameOf: (kind: K) => string,
): K[] {
  const needle = folded(query.trim());
  if (needle.length < KIND_QUERY_MIN_LENGTH) return [];
  return kinds.filter((kind) => {
    if (kind === 'custom') return false;
    const name = folded(nameOf(kind).trim());
    return name !== '' && (name.includes(needle) || needle.includes(name));
  });
}
