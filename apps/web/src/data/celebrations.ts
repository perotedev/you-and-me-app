import type { TFunction } from 'i18next';
import {
  addDays,
  type Celebration,
  type ChapterKind,
  chapterKindKey,
  celebrationsOn,
  type MilestoneKind,
  milestoneKindKey,
  twelveMonthsFrom,
  upcomingCelebrations,
} from 'shared';

import type { Profile } from '@/auth/AuthProvider';

import type { CoupleData } from './story';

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

/** The browser's region, as the app uses the device region for the couple's day. */
function browserCountry(): string | null {
  for (const tag of navigator.languages) {
    const region = tag.split('-')[1]?.toUpperCase();
    if (region && /^[A-Z]{2}$/.test(region)) return region;
  }
  return null;
}

/** Today's first celebration, or else the next one within twelve months. */
export function nextCelebration(
  data: CoupleData,
  profile: Profile | null,
  locale: string,
  today: string,
): Celebration | null {
  const input = {
    chapters: data.chapters,
    milestones: data.milestones,
    moments: data.moments,
    monthiversary: profile?.celebrate_monthiversary ?? true,
    country: profile?.country ?? browserCountry(),
    locale,
  };
  const todays = celebrationsOn(today, input).filter((item) => item.type !== 'onThisDay');
  if (todays[0]) return todays[0];
  return upcomingCelebrations(addDays(today, 1), twelveMonthsFrom(today), input)[0] ?? null;
}
