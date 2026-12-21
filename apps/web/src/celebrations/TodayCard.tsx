import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { Celebration } from 'shared';

import { type CelebrationsView, UPCOMING_COUNT } from '@/data/celebrations';
import { useSignedUrls } from '@/data/useSignedUrls';

import { CelebrationRow } from './CelebrationRow';

const MEDIA_BUCKET = 'media';

/** The thumbnails of a list of celebrations, asked for once each. */
export function useCoverUrls(view: CelebrationsView, celebrations: Celebration[]) {
  const keys = new Set<string>();
  for (const celebration of celebrations) {
    const cover = view.covers.get(celebration.key);
    if (cover) keys.add(cover.thumbKey);
  }
  return useSignedUrls(MEDIA_BUCKET, [...keys]);
}

/**
 * The Home "Today" card: today's celebrations (or a quiet message), the next dates with the
 * days left, and a link to the Celebrations page. Hidden when the space has no entries.
 */
export function TodayCard({ view, today }: { view: CelebrationsView; today: string }) {
  const { t } = useTranslation();
  const next = view.upcoming.slice(0, UPCOMING_COUNT);
  const covers = useCoverUrls(view, [...view.todays, ...next]);
  if (!view.hasEntries) return null;
  return (
    <section className="card flex flex-col gap-3 p-5" aria-labelledby="today-title">
      <h2 id="today-title" className="font-display text-2xl font-bold text-ink">
        {t('celebrations.today')}
      </h2>
      {view.todays.length === 0 ? (
        <p className="text-muted">{t('celebrations.nothingToday')}</p>
      ) : (
        view.todays.map((celebration) => (
          <CelebrationRow
            key={celebration.key}
            celebration={celebration}
            cover={view.covers.get(celebration.key)}
            urls={covers.urls}
            urlsReady={covers.ready}
          />
        ))
      )}
      {next.length > 0 ? (
        <>
          <h3 className="mt-1 text-sm font-bold tracking-[0.15em] text-muted uppercase">
            {t('celebrations.upcoming')}
          </h3>
          {next.map((celebration) => (
            <CelebrationRow
              key={celebration.key}
              celebration={celebration}
              cover={view.covers.get(celebration.key)}
              urls={covers.urls}
              urlsReady={covers.ready}
              today={today}
            />
          ))}
        </>
      ) : null}
      <Link to="/celebrations" className="self-start font-semibold text-accent hover:underline">
        {t('celebrations.seeAll')}
      </Link>
    </section>
  );
}
