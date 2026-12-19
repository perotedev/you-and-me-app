import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AVATAR_BUCKET, formatDate, localToday, togetherFor } from 'shared';

import { useAuth, type Couple, type Profile } from '@/auth/AuthProvider';
import { Aurora } from '@/components/bits/Aurora';
import { FadeIn } from '@/components/bits/FadeIn';
import { FloatingHearts } from '@/components/bits/FloatingHearts';
import BlurText from '@/components/bits/react-bits/BlurText';
import CountUp from '@/components/bits/react-bits/CountUp';
import { Icon } from '@/components/icons';
import { Photo } from '@/components/Photo';
import { usePhotoViewer } from '@/components/PhotoViewer';
import { StatusView } from '@/components/StatusView';
import { celebrationText, nextCelebration } from '@/data/celebrations';
import type { CoupleData, Moment, Photo as StoryPhoto } from '@/data/story';
import { useCoupleData } from '@/data/useCoupleData';
import { useSignedUrls } from '@/data/useSignedUrls';
import { dateFromIso, daysBetween } from '@/lib/dates';
import { numberLocale } from '@/i18n';

const MEDIA_BUCKET = 'media';
const RECENT_COUNT = 3;

/** Hours, minutes and seconds of today so far, ticking while the page is visible. */
const UNITS = ['years', 'months', 'days'] as const;
const LONG = 'long';

function useClock(): string {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer: number | undefined;
    const start = () => {
      window.clearInterval(timer);
      if (document.visibilityState === 'visible') {
        setNow(new Date());
        timer = window.setInterval(() => setNow(new Date()), 1000);
      }
    };
    start();
    document.addEventListener('visibilitychange', start);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', start);
    };
  }, []);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(now.getHours())} : ${pad(now.getMinutes())} : ${pad(now.getSeconds())}`;
}

const AVATAR = 'h-20 w-20 rounded-full ring-4 ring-white';

/**
 * A round profile photo: the stored photo, else the Google picture, else the initial (also
 * when the photo cannot load). Without a profile (partner not joined) it is an empty circle.
 */
function Avatar({ profile, url, ready }: { profile?: Profile; url?: string; ready: boolean }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  if (!profile) {
    return (
      <div
        className={`${AVATAR} flex items-center justify-center bg-tint text-accent/40`}
        aria-hidden="true"
      >
        <Icon name="heart" className="h-8 w-8" />
      </div>
    );
  }
  const external = profile.avatar_path ? undefined : (profile.avatar_url ?? undefined);
  const src = url ?? external;
  const hasPhoto = Boolean(profile.avatar_path ?? profile.avatar_url);
  const failed = (ready && !src) || (src !== undefined && failedSrc === src);
  if (!hasPhoto || failed) {
    return (
      <div
        className={`${AVATAR} flex items-center justify-center bg-tint font-display text-3xl text-accent`}
        role="img"
        aria-label={profile.display_name}
      >
        {profile.display_name.slice(0, 1).toUpperCase()}
      </div>
    );
  }
  return (
    <div className={`${AVATAR} relative overflow-hidden`}>
      {loadedSrc === src ? null : <div className="skeleton absolute inset-0" aria-hidden="true" />}
      {src ? (
        <img
          src={src}
          alt={profile.display_name}
          referrerPolicy="no-referrer"
          onLoad={() => setLoadedSrc(src)}
          onError={() => setFailedSrc(src)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : null}
    </div>
  );
}

/** A filled heart in the member's palette color, between the two names. */
function NameHeart() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="mx-2 inline h-7 w-7 shrink-0 text-accent"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M12 20.5s-7.5-4.6-9.6-9.2C.9 7.9 3 4 6.7 4c2 0 3.5 1.1 4.3 2.4C11.8 5.1 13.3 4 15.3 4 19 4 21.1 7.9 19.6 11.3 17.5 15.9 12 20.5 12 20.5z"
      />
    </svg>
  );
}

function Hero({ couple, data }: { couple: Couple; data: CoupleData }) {
  const { t } = useTranslation();
  const clock = useClock();
  const today = localToday();
  const start = useMemo(
    () => [...data.chapters].map((chapter) => chapter.startedOn).sort()[0] ?? null,
    [data.chapters],
  );
  const together = start ? togetherFor(start, today) : null;
  const paths = couple.members.flatMap((member) =>
    member.avatar_path ? [member.avatar_path] : [],
  );
  const avatars = useSignedUrls(AVATAR_BUCKET, paths);
  const [me, partner] = couple.members;
  // "Bruna ♥ Paulo"; the couple's own name until the partner has joined.
  const names = me && partner ? { first: me.display_name, second: partner.display_name } : null;

  return (
    <section className="card relative overflow-hidden px-6 pt-8 pb-7 text-center">
      <Aurora gender={couple.members[0]?.gender} />
      <FloatingHearts />
      <div className="relative flex justify-center -space-x-4">
        {[0, 1].map((slot) => {
          const member = couple.members[slot];
          return (
            <Avatar
              key={member?.id ?? slot}
              profile={member}
              url={member?.avatar_path ? avatars.urls.get(member.avatar_path) : undefined}
              ready={avatars.ready}
            />
          );
        })}
      </div>
      <div
        role="heading"
        aria-level={1}
        aria-label={names ? t('web.hero.names', names) : couple.name}
        className="relative mt-4 flex flex-wrap items-center justify-center font-display text-3xl font-bold text-ink"
      >
        {names ? (
          <>
            <BlurText text={names.first} animateBy="words" trigger="load" />
            <NameHeart />
            <BlurText text={names.second} animateBy="words" trigger="load" />
          </>
        ) : (
          <BlurText text={couple.name} animateBy="words" trigger="load" />
        )}
      </div>
      {together && start ? (
        <div className="relative">
          <p className="mt-5 text-xs font-bold tracking-[0.2em] text-accent uppercase">
            {t('web.hero.together')}
          </p>
          <div className="mt-3 grid grid-cols-3 gap-3">
            {UNITS.map((unit) => (
              <div key={unit} className="rounded-2xl bg-white/70 px-2 py-3 shadow-sm">
                <CountUp
                  to={together[unit]}
                  mode="roll"
                  easing="spring"
                  className="font-display text-4xl font-bold text-accent"
                />
                <p className="mt-1 text-[0.7rem] font-bold tracking-[0.15em] text-muted uppercase">
                  {t(`web.hero.${unit}`, { count: together[unit] })}
                </p>
              </div>
            ))}
          </div>
          <p className="mx-auto mt-4 w-fit rounded-full bg-white/70 px-5 py-2 font-mono text-lg font-semibold tracking-wider text-accent tabular-nums">
            {clock}
          </p>
          <p className="mt-3 text-sm text-muted">
            {t('web.hero.since', {
              date: formatDate(dateFromIso(start), 'long', numberLocale()),
            })}
          </p>
        </div>
      ) : (
        <p className="relative mt-4 text-sm text-muted">{t('web.hero.noChapters')}</p>
      )}
    </section>
  );
}

function NextDate({ data }: { data: CoupleData }) {
  const { t, i18n } = useTranslation();
  const auth = useAuth();
  const today = localToday();
  const next = nextCelebration(data, auth?.profile ?? null, i18n.language, today);
  if (!next) return null;
  const days = daysBetween(today, next.date);
  return (
    <div className="card flex items-center gap-4 p-4">
      <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-tint text-accent">
        <Icon name="calendar" className="h-6 w-6" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold tracking-[0.15em] text-muted uppercase">
          {t('web.hero.next')}
        </p>
        <p className="truncate font-semibold text-ink">
          {celebrationText(next, t, numberLocale())}
        </p>
        <p className="text-sm text-muted">
          {formatDate(dateFromIso(next.date), LONG, numberLocale())}
        </p>
      </div>
      <span className="pill shrink-0">
        {days === 0 ? t('web.hero.today') : t('web.hero.inDays', { count: days })}
      </span>
    </div>
  );
}

function RecentMoments({
  moments,
  onOpen,
}: {
  moments: Moment[];
  onOpen: (photos: StoryPhoto[], index: number) => void;
}) {
  const { t } = useTranslation();
  const recent = [...moments]
    .filter((moment) => moment.photos.length > 0)
    .sort((a, b) => b.happenedOn.localeCompare(a.happenedOn))
    .slice(0, RECENT_COUNT);
  const thumbs = useSignedUrls(
    MEDIA_BUCKET,
    recent.flatMap((moment) => (moment.photos[0] ? [moment.photos[0].thumbKey] : [])),
  );
  if (recent.length === 0) return null;
  return (
    <div className="flex justify-center gap-3 pt-2">
      {recent.map((moment, index) => {
        const key = moment.photos[0]?.thumbKey ?? '';
        return (
          <button
            type="button"
            key={moment.id}
            onClick={() => onOpen(moment.photos, 0)}
            aria-label={t('gallery.openEntry', { name: moment.title })}
            className="w-28 rounded-md bg-white p-1.5 pb-3 text-left shadow-lg transition-transform hover:scale-105"
            style={{ transform: `rotate(${(index - 1) * 4}deg)` }}
          >
            <Photo
              src={thumbs.urls.get(key)}
              failed={thumbs.ready && !thumbs.urls.get(key)}
              className="aspect-square w-full rounded-sm"
            />
            <span className="mt-1.5 block truncate text-center text-xs font-semibold text-ink">
              {moment.title}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function HomePage({ couple }: { couple: Couple }) {
  const state = useCoupleData(couple.id);
  const viewer = usePhotoViewer(state.status === 'ready' ? state.data : null);
  if (state.status !== 'ready') return <StatusView state={state} />;
  return (
    <div className="flex flex-col gap-4">
      {viewer.element}
      <FadeIn>
        <Hero couple={couple} data={state.data} />
      </FadeIn>
      <FadeIn delay={0.1}>
        <NextDate data={state.data} />
      </FadeIn>
      <FadeIn delay={0.2}>
        <RecentMoments moments={state.data.moments} onOpen={viewer.open} />
      </FadeIn>
    </div>
  );
}
