/**
 * The celebrations of a day, computed from the couple's chapters, milestones and moments.
 * Shared by the Home card, the Celebrations screen, the device notifications and the
 * send-celebrations Edge Function (copied there by `pnpm functions:shared`), so it has no
 * imports. Dates are local calendar dates as `YYYY-MM-DD`; nothing here uses a time zone.
 */

export type CelebrationType = 'couplesDay' | 'anniversary' | 'monthiversary' | 'days' | 'onThisDay';

export interface CelebrationEntry {
  table: 'chapter' | 'milestone' | 'moment';
  id: string;
  /** The entry's own name, or null for a listed kind without one. */
  title: string | null;
  /** The chapter or milestone kind; null for a moment. */
  kind: string | null;
}

export interface Celebration {
  /** Stable across runs, such as `anniversary:milestone:<id>:2026-02-14`. */
  key: string;
  type: CelebrationType;
  date: string;
  /** Years for anniversaries and on this day, months for the mesversário, days for days. */
  count: number | null;
  entry: CelebrationEntry | null;
  /** For the couple's day: the country whose date it is. */
  country: string | null;
}

export interface CelebrationInput {
  chapters: readonly { id: string; kind: string; title: string | null; startedOn: string }[];
  milestones: readonly { id: string; kind: string; title: string | null; happenedOn: string }[];
  moments: readonly { id: string; title: string; happenedOn: string }[];
  monthiversary: boolean;
  /** ISO country code of the device region, or null when unknown. */
  country: string | null;
  locale: string;
}

/** The couple's day by country, as `MM-DD`; any other country uses the default. */
export const COUPLES_DAY: Readonly<Record<string, string>> = { BR: '06-12' };
export const DEFAULT_COUPLES_DAY = '02-14';

/** The chapter kind the mesversário counts from. */
export const MONTHIVERSARY_CHAPTER_KIND = 'dating';

interface Ymd {
  y: number;
  m: number;
  d: number;
}

function parse(iso: string): Ymd {
  return { y: Number(iso.slice(0, 4)), m: Number(iso.slice(5, 7)), d: Number(iso.slice(8, 10)) };
}

function isLeap(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function dayNumber(iso: string): number {
  const { y, m, d } = parse(iso);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

/** The date `days` after `iso` (negative goes back). */
export function addDays(iso: string, days: number): string {
  return new Date((dayNumber(iso) + days) * 86_400_000).toISOString().slice(0, 10);
}

/**
 * Years since `entry` when `day` is its anniversary, otherwise null. 29 February falls on
 * 28 February in years that are not leap years.
 */
function yearsOn(entry: string, day: Ymd): number | null {
  const e = parse(entry);
  if (day.y <= e.y) return null;
  const sameDay = e.m === day.m && e.d === day.d;
  const leapDay = e.m === 2 && e.d === 29 && day.m === 2 && day.d === 28 && !isLeap(day.y);
  return sameDay || leapDay ? day.y - e.y : null;
}

function earliest<T>(items: readonly T[], dateOf: (item: T) => string): T | null {
  let found: T | null = null;
  for (const item of items) if (!found || dateOf(item) < dateOf(found)) found = item;
  return found;
}

/** Whole months from `start` to `day` when `day` is a mesversário, otherwise null. */
function monthsOn(start: string, day: Ymd): number | null {
  const s = parse(start);
  const months = (day.y - s.y) * 12 + (day.m - s.m);
  if (months <= 0 || months % 12 === 0) return null;
  return day.d === Math.min(s.d, daysInMonth(day.y, day.m)) ? months : null;
}

/** 100, 200, … 1,000 days, then every 1,000 days. */
export function isRoundDayCount(days: number): boolean {
  return days > 0 && (days <= 1000 ? days % 100 === 0 : days % 1000 === 0);
}

function couplesDayCountry(input: CelebrationInput): string | null {
  return input.country ?? (input.locale === 'pt-BR' ? 'BR' : null);
}

function celebration(
  type: CelebrationType,
  date: string,
  count: number | null,
  entry: CelebrationEntry | null,
  country: string | null = null,
): Celebration {
  const id = entry ? `${entry.table}:${entry.id}` : (country ?? '-');
  return { key: `${type}:${id}:${date}`, type, date, count, entry, country };
}

/**
 * Everything celebrated on `date`, in display order: the couple's day, milestone
 * anniversaries, chapter anniversaries, the mesversário, the round day count, then on this
 * day. A milestone appears once, as its anniversary; on this day lists moments.
 */
export function celebrationsOn(date: string, input: CelebrationInput): Celebration[] {
  const day = parse(date);
  const result: Celebration[] = [];

  const country = couplesDayCountry(input);
  const couplesDay = (country && COUPLES_DAY[country]) || DEFAULT_COUPLES_DAY;
  if (date.slice(5) === couplesDay) {
    result.push(celebration('couplesDay', date, null, null, country));
  }

  for (const milestone of input.milestones) {
    const years = yearsOn(milestone.happenedOn, day);
    if (years !== null) {
      result.push(
        celebration('anniversary', date, years, {
          table: 'milestone',
          id: milestone.id,
          title: milestone.title,
          kind: milestone.kind,
        }),
      );
    }
  }

  for (const chapter of input.chapters) {
    const years = yearsOn(chapter.startedOn, day);
    if (years !== null) {
      result.push(
        celebration('anniversary', date, years, {
          table: 'chapter',
          id: chapter.id,
          title: chapter.title,
          kind: chapter.kind,
        }),
      );
    }
  }

  if (input.monthiversary) {
    const dating = earliest(
      input.chapters.filter((chapter) => chapter.kind === MONTHIVERSARY_CHAPTER_KIND),
      (chapter) => chapter.startedOn,
    );
    const months = dating ? monthsOn(dating.startedOn, day) : null;
    if (dating && months !== null) {
      result.push(
        celebration('monthiversary', date, months, {
          table: 'chapter',
          id: dating.id,
          title: dating.title,
          kind: dating.kind,
        }),
      );
    }
  }

  const first = earliest(input.chapters, (chapter) => chapter.startedOn);
  if (first) {
    const days = dayNumber(date) - dayNumber(first.startedOn);
    if (isRoundDayCount(days)) result.push(celebration('days', date, days, null));
  }

  for (const moment of input.moments) {
    const years = yearsOn(moment.happenedOn, day);
    if (years !== null) {
      result.push(
        celebration('onThisDay', date, years, {
          table: 'moment',
          id: moment.id,
          title: moment.title,
          kind: null,
        }),
      );
    }
  }

  return result;
}

/**
 * The celebrations from `from` through `to`, both included, in date order. On this day is
 * left out unless asked for: the screens list it only for today.
 */
export function upcomingCelebrations(
  from: string,
  to: string,
  input: CelebrationInput,
  options: { onThisDay?: boolean } = {},
): Celebration[] {
  const result: Celebration[] = [];
  for (let date = from; date <= to; date = addDays(date, 1)) {
    for (const item of celebrationsOn(date, input)) {
      if (item.type !== 'onThisDay' || options.onThisDay) result.push(item);
    }
  }
  return result;
}

/** The last day of the twelve months that start on `from`. */
export function twelveMonthsFrom(from: string): string {
  const { y, m, d } = parse(from);
  const next = `${String(y + 1).padStart(4, '0')}-${String(m).padStart(2, '0')}-`;
  const day = Math.min(d, daysInMonth(y + 1, m));
  return addDays(`${next}${String(day).padStart(2, '0')}`, -1);
}
