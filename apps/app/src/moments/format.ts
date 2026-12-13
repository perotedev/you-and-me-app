import type { TFunction } from 'i18next';
import { formatDate } from 'shared';

import { dateFromIso } from '@/components/dates';

/** "June 12, 2024" or "January 3, 2024 – January 15, 2024" in the formatting locale. */
export function momentWhen(
  moment: { happenedOn: string; endedOn: string | null },
  t: TFunction,
  locale: string,
): string {
  const from = formatDate(dateFromIso(moment.happenedOn), 'long', locale);
  if (!moment.endedOn || moment.endedOn === moment.happenedOn) return from;
  const to = formatDate(dateFromIso(moment.endedOn), 'long', locale);
  return t('moments.range', { from, to });
}
