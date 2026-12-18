import type { TFunction } from 'i18next';
import {
  type Celebration,
  type ChapterKind,
  chapterKindKey,
  type MilestoneKind,
  milestoneKindKey,
} from 'shared';

/** The name of a celebration's entry: its own title, or its kind in the app language. */
function entryName(celebration: Celebration, t: TFunction): string {
  const entry = celebration.entry;
  if (!entry) return '';
  if (entry.title) return entry.title;
  // The database only accepts the listed kinds (check constraints).
  if (entry.table === 'chapter') return t(chapterKindKey(entry.kind as ChapterKind));
  if (entry.table === 'milestone') return t(milestoneKindKey(entry.kind as MilestoneKind));
  return '';
}

/** One celebration as a line of text: "Wedding · 8 years", "100 days together"… */
export function celebrationText(celebration: Celebration, t: TFunction, numberLocale: string) {
  const count = celebration.count ?? 0;
  switch (celebration.type) {
    case 'couplesDay':
      return celebration.country === 'BR'
        ? t('celebrations.lines.couplesDayBrazil')
        : t('celebrations.lines.couplesDayValentine');
    case 'days':
      return t('celebrations.lines.days', {
        count,
        formatted: count.toLocaleString(numberLocale),
      });
    case 'monthiversary':
      return t('celebrations.lines.monthiversary', { count });
    case 'anniversary':
      return t('celebrations.lines.anniversary', { count, name: entryName(celebration, t) });
    case 'onThisDay':
      return t('celebrations.lines.onThisDay', { count, name: entryName(celebration, t) });
  }
}
