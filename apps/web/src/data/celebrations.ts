import type { TFunction } from 'i18next';
import {
  addDays,
  type Celebration,
  type CelebrationInput,
  celebratedDate,
  type ChapterKind,
  chapterKindKey,
  celebrationsOn,
  type DatedPhoto,
  type MilestoneKind,
  milestoneKindKey,
  nearestPhoto,
  twelveMonthsFrom,
  upcomingCelebrations,
} from 'shared';

import type { Profile } from '@/auth/AuthProvider';
import { browserCountry } from '@/lib/region';

import type { CoupleData, Photo } from './story';

/** How many upcoming dates the Home card lists. */
export const UPCOMING_COUNT = 3;

function entryName(celebration: Celebration, t: TFunction): string {
  const entry = celebration.entry;
  if (!entry) return '';
  if (entry.title) return entry.title;
  // The database only accepts the listed kinds (check constraints).
  if (entry.table === 'chapter') return t(chapterKindKey(entry.kind as ChapterKind));
  if (entry.table === 'milestone') return t(milestoneKindKey(entry.kind as MilestoneKind));
  return '';
}

/** One celebration as a line of text, as the app writes it. */
export function celebrationText(celebration: Celebration, t: TFunction, numberLocale: string) {
  const count = celebration.count ?? 0;
  switch (celebration.type) {
    case 'couplesDay':
      return celebration.country === 'BR'
        ? t('celebrations.lines.couplesDayBrazil')
        : t('celebrations.lines.couplesDayValentine');
    case 'days':
      return t('celebrations.lines.days', { count, formatted: count.toLocaleString(numberLocale) });
    case 'monthiversary':
      return t('celebrations.lines.monthiversary', { count });
    case 'anniversary':
      return t('celebrations.lines.anniversary', { count, name: entryName(celebration, t) });
    case 'onThisDay':
      return t('celebrations.lines.onThisDay', { count, name: entryName(celebration, t) });
  }
}

export interface CelebrationsView {
  /** True when the couple has at least one chapter, milestone or moment. */
  hasEntries: boolean;
  /** Today's celebrations, "on this day" included. */
  todays: Celebration[];
  /** From tomorrow through the next twelve months, without "on this day". */
  upcoming: Celebration[];
  /** The photo of each celebration: its entry's first photo, or one from the day it remembers. */
  covers: Map<string, Photo>;
}

/**
 * For each date without its own moment or milestone, a photo from the day it remembers, or
 * the nearest one within a couple of weeks. Each photo is dated by its moment or milestone.
 */
function dayPhotos(
  celebrations: Celebration[],
  input: CelebrationInput,
  data: CoupleData,
  today: string,
): Map<string, Photo> {
  const byId = new Map<string, Photo>();
  const dated: DatedPhoto[] = [];
  for (const moment of data.moments) {
    for (const photo of moment.photos) {
      byId.set(photo.id, photo);
      dated.push({
        id: photo.id,
        from: moment.happenedOn,
        to: moment.endedOn ?? moment.happenedOn,
      });
    }
  }
  for (const milestone of data.milestones) {
    for (const photo of milestone.photos) {
      byId.set(photo.id, photo);
      dated.push({ id: photo.id, from: milestone.happenedOn, to: milestone.happenedOn });
    }
  }
  const result = new Map<string, Photo>();
  for (const celebration of celebrations) {
    const target = celebratedDate(celebration, input);
    const id = target ? nearestPhoto(target, dated, celebration.key, today) : null;
    const photo = id ? byId.get(id) : undefined;
    if (photo) result.set(celebration.key, photo);
  }
  return result;
}

/**
 * The member's celebrations: today's and the next twelve months', from the couple's entries,
 * their mesversário setting, their country (else the browser's region) and the app language,
 * with the photo each one shows.
 */
export function celebrationsView(
  data: CoupleData,
  profile: Pick<Profile, 'celebrate_monthiversary' | 'country'> | null,
  locale: string,
  today: string,
  languages?: readonly string[],
): CelebrationsView {
  const input: CelebrationInput = {
    chapters: data.chapters,
    milestones: data.milestones,
    moments: data.moments,
    monthiversary: profile?.celebrate_monthiversary ?? true,
    country: profile?.country ?? browserCountry(languages),
    locale,
  };
  const todays = celebrationsOn(today, input);
  const upcoming = upcomingCelebrations(addDays(today, 1), twelveMonthsFrom(today), input);
  const all = [...todays, ...upcoming];
  const covers = dayPhotos(all, input, data, today);
  const moments = new Map(data.moments.map((moment) => [moment.id, moment]));
  const milestones = new Map(data.milestones.map((milestone) => [milestone.id, milestone]));
  for (const celebration of all) {
    const entry = celebration.entry;
    const own =
      entry?.table === 'moment'
        ? moments.get(entry.id)?.photos[0]
        : entry?.table === 'milestone'
          ? milestones.get(entry.id)?.photos[0]
          : undefined;
    if (own) covers.set(celebration.key, own);
  }
  return {
    hasEntries: data.chapters.length + data.milestones.length + data.moments.length > 0,
    todays,
    upcoming,
    covers,
  };
}
