import type { Celebration, CelebrationInput } from './celebrations';

/** How far, in days, a photo may be from the celebrated date and still stand for it. */
export const PHOTO_WINDOW_DAYS = 15;

/** A photo with the date of the moment or milestone it belongs to (a period for a trip). */
export interface DatedPhoto {
  id: string;
  /** First day, YYYY-MM-DD. */
  from: string;
  /** Last day, YYYY-MM-DD; the same as `from` for a single day. */
  to: string;
}

/**
 * The date a celebration remembers: one day (a chapter's start, or the first chapter's start
 * for a day count), or a day of the year in any year (the couple's day).
 */
export type CelebratedDate = { date: string } | { monthDay: string };

const DAY_MS = 86_400_000;

function dayNumber(iso: string): number {
  const [year, month, day] = iso.split('-').map(Number) as [number, number, number];
  return Date.UTC(year, month - 1, day) / DAY_MS;
}

function isLeap(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** The day `MM-DD` in a year, with 29 February on the 28th in other years. */
function inYear(monthDay: string, year: number): string {
  const day = monthDay === '02-29' && !isLeap(year) ? '02-28' : monthDay;
  return `${String(year).padStart(4, '0')}-${day}`;
}

/** Days between a period and a day: 0 inside it. */
function distanceToDay(photo: DatedPhoto, day: number): number {
  const from = dayNumber(photo.from);
  const to = dayNumber(photo.to);
  if (day < from) return from - day;
  if (day > to) return day - to;
  return 0;
}

function distance(photo: DatedPhoto, target: CelebratedDate): number {
  if ('date' in target) return distanceToDay(photo, dayNumber(target.date));
  const first = Number(photo.from.slice(0, 4)) - 1;
  const last = Number(photo.to.slice(0, 4)) + 1;
  let best = Infinity;
  for (let year = first; year <= last; year += 1) {
    best = Math.min(best, distanceToDay(photo, dayNumber(inYear(target.monthDay, year))));
  }
  return best;
}

/** FNV-1a 32-bit hash of a string, as an unsigned integer. */
function hash(text: string): number {
  let value = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.charCodeAt(index);
    value = Math.imul(value, 0x01000193) >>> 0;
  }
  return value >>> 0;
}

/**
 * The date a celebration without its own moment or milestone remembers, or null for one that
 * shows its own entry's photo (a moment or milestone) or has nothing to remember.
 */
export function celebratedDate(
  celebration: Celebration,
  input: Pick<CelebrationInput, 'chapters'>,
): CelebratedDate | null {
  const { entry, type } = celebration;
  if (type === 'couplesDay') return { monthDay: celebration.date.slice(5) };
  if (type === 'days') {
    const starts = input.chapters.map((chapter) => chapter.startedOn).sort();
    return starts[0] ? { date: starts[0] } : null;
  }
  if (entry?.table === 'chapter') {
    const chapter = input.chapters.find((item) => item.id === entry.id);
    return chapter ? { date: chapter.startedOn } : null;
  }
  return null;
}

/**
 * A photo from the celebrated date, or the nearest one within `PHOTO_WINDOW_DAYS`; null when
 * there is none that close. Several photos equally close are picked among at random, the same
 * all day: the same photos, key and day always give the same photo.
 *
 * @param key the celebration's key
 * @param day the device's local date (YYYY-MM-DD)
 */
export function nearestPhoto(
  target: CelebratedDate,
  photos: readonly DatedPhoto[],
  key: string,
  day: string,
): string | null {
  let best = Infinity;
  let closest: string[] = [];
  for (const photo of photos) {
    const gap = distance(photo, target);
    if (gap > PHOTO_WINDOW_DAYS) continue;
    if (gap < best) {
      best = gap;
      closest = [photo.id];
    } else if (gap === best) {
      closest.push(photo.id);
    }
  }
  if (closest.length === 0) return null;
  const pool = [...new Set(closest)].sort();
  return pool[hash(`${day}|${key}`) % pool.length] ?? null;
}
