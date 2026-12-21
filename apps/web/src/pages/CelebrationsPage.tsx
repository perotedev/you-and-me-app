import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { type Celebration, localToday } from 'shared';

import { useAuth } from '@/auth/AuthProvider';
import { CelebrationRow } from '@/celebrations/CelebrationRow';
import { useCoverUrls } from '@/celebrations/TodayCard';
import { Screen } from '@/components/Screen';
import { StatusView } from '@/components/StatusView';
import { celebrationsView } from '@/data/celebrations';
import type { CoupleData } from '@/data/story';
import { useCoupleData } from '@/data/useCoupleData';
import { numberLocale } from '@/i18n';
import { dateFromIso } from '@/lib/dates';

/** Celebrations by month, as `[YYYY-MM, items]` in date order. */
export function byMonth(items: Celebration[]): [string, Celebration[]][] {
  const months = new Map<string, Celebration[]>();
  for (const item of items) {
    const month = item.date.slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), item]);
  }
  return [...months.entries()];
}

function Celebrations({ data }: { data: CoupleData }) {
  const { t, i18n } = useTranslation();
  const auth = useAuth();
  const today = localToday();
  const view = useMemo(
    () => celebrationsView(data, auth?.profile ?? null, i18n.language, today),
    [data, auth?.profile, i18n.language, today],
  );
  const onThisDay = view.todays.filter((item) => item.type === 'onThisDay');
  const months = byMonth([
    ...view.todays.filter((item) => item.type !== 'onThisDay'),
    ...view.upcoming,
  ]);
  const covers = useCoverUrls(view, [...view.todays, ...view.upcoming]);
  const monthName = (month: string) =>
    new Intl.DateTimeFormat(numberLocale(), { month: 'long', year: 'numeric' }).format(
      dateFromIso(`${month}-01`),
    );
  const row = (celebration: Celebration, withDate: boolean) => (
    <CelebrationRow
      key={celebration.key}
      celebration={celebration}
      cover={view.covers.get(celebration.key)}
      urls={covers.urls}
      urlsReady={covers.ready}
      today={withDate ? today : undefined}
    />
  );

  return (
    <div className="flex flex-col gap-4">
      {onThisDay.length > 0 ? (
        <section className="card flex flex-col gap-3 p-5" aria-labelledby="on-this-day">
          <h2 id="on-this-day" className="font-display text-2xl font-bold text-ink">
            {t('celebrations.onThisDay')}
          </h2>
          {onThisDay.map((celebration) => row(celebration, false))}
        </section>
      ) : null}
      {months.length === 0 ? <p className="text-muted">{t('celebrations.empty')}</p> : null}
      {months.map(([month, items]) => (
        <section key={month} className="card flex flex-col gap-3 p-5" aria-label={monthName(month)}>
          <h2 className="font-display text-2xl font-bold text-ink first-letter:uppercase">
            {monthName(month)}
          </h2>
          {items.map((celebration) => row(celebration, celebration.date !== today))}
        </section>
      ))}
    </div>
  );
}

/** Every celebration from today through the next twelve months, grouped by month. */
export function CelebrationsPage() {
  const { t } = useTranslation();
  const state = useCoupleData();
  // Opened from the Home's card, below its fold: start at the top.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  return (
    <Screen title={t('celebrations.title')} backTo="/">
      {state.status === 'ready' ? <Celebrations data={state.data} /> : <StatusView state={state} />}
    </Screen>
  );
}
