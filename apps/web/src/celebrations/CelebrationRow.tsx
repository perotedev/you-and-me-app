import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { type Celebration, formatDate } from 'shared';

import { Icon, type IconName } from '@/components/icons';
import { Photo as PhotoView } from '@/components/Photo';
import { celebrationText } from '@/data/celebrations';
import type { Photo } from '@/data/story';
import { numberLocale } from '@/i18n';
import { dateFromIso, daysBetween } from '@/lib/dates';

const ICON_BY_TYPE: Record<Celebration['type'], IconName> = {
  couplesDay: 'heart',
  anniversary: 'star',
  monthiversary: 'heart',
  days: 'calendar',
  onThisDay: 'image',
};

/**
 * Where a celebration opens: a moment or milestone opens itself, a chapter's anniversary the
 * Story, any other date (mesversário, day count, couple's day) the Gallery when it shows a
 * photo; null when it opens nothing.
 */
export function celebrationTarget(celebration: Celebration, hasCover: boolean): string | null {
  const entry = celebration.entry;
  if (entry?.table === 'moment') return `/moments/${entry.id}`;
  if (entry?.table === 'milestone') return `/milestones/${entry.id}`;
  if (entry?.table === 'chapter' && celebration.type === 'anniversary') return '/story';
  return hasCover ? '/photos' : null;
}

interface Props {
  celebration: Celebration;
  cover: Photo | undefined;
  /** Signed thumbnail links by key, and whether they were asked for. */
  urls: Map<string, string>;
  urlsReady: boolean;
  /** Today's date; given for upcoming dates, which then show their date and days left. */
  today?: string;
}

/** One celebration: its photo or icon, its text and, for upcoming dates, when it is. */
export function CelebrationRow({ celebration, cover, urls, urlsReady, today }: Props) {
  const { t } = useTranslation();
  const text = celebrationText(celebration, t, numberLocale());
  const date = today ? formatDate(dateFromIso(celebration.date), 'long', numberLocale()) : null;
  const days = today ? daysBetween(today, celebration.date) : null;
  const when = days === null ? null : t('web.hero.inDays', { count: days });
  const target = celebrationTarget(celebration, Boolean(cover));
  const src = cover ? urls.get(cover.thumbKey) : undefined;

  const content = (
    <>
      {cover ? (
        <PhotoView src={src} failed={urlsReady && !src} className="h-12 w-12 shrink-0 rounded-xl" />
      ) : (
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-tint text-accent">
          <Icon name={ICON_BY_TYPE[celebration.type]} className="h-6 w-6" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-ink">{text}</span>
        {date ? <span className="block text-sm text-muted">{date}</span> : null}
      </span>
      {when ? <span className="pill shrink-0">{when}</span> : null}
    </>
  );
  const label = [text, date, when].filter(Boolean).join(', ');
  const row = 'flex items-center gap-3 rounded-2xl p-1 text-left';
  return target ? (
    <Link to={target} aria-label={label} className={`${row} transition-colors hover:bg-tint`}>
      {content}
    </Link>
  ) : (
    <div className={row}>{content}</div>
  );
}
