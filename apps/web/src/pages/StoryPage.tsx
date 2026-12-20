import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import {
  buildStory,
  chapterKindKey,
  formatDate,
  localToday,
  milestoneKindKey,
  type StoryEntry,
} from 'shared';

import { AddMenu } from '@/components/AddMenu';
import { FadeIn } from '@/components/bits/FadeIn';
import { Icon } from '@/components/icons';
import { Photo } from '@/components/Photo';
import { StatusView } from '@/components/StatusView';
import type { Milestone, Moment, Photo as StoryPhoto } from '@/data/story';
import { useCoupleData } from '@/data/useCoupleData';
import { useSignedUrls, type SignedUrls } from '@/data/useSignedUrls';
import { dateFromIso } from '@/lib/dates';
import { numberLocale } from '@/i18n';

const MEDIA_BUCKET = 'media';

type Entry = StoryEntry<Milestone, Moment>;

/** A row's first photo, or the entry's icon when it has none. */
function Cover({
  photos,
  thumbs,
  icon,
}: {
  photos: StoryPhoto[];
  thumbs: SignedUrls;
  icon: 'star' | 'heart';
}) {
  const cover = photos[0];
  if (!cover) {
    return (
      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-tint text-accent">
        <Icon name={icon} />
      </div>
    );
  }
  const url = thumbs.urls.get(cover.thumbKey);
  return (
    <Photo src={url} failed={thumbs.ready && !url} className="h-14 w-14 shrink-0 rounded-2xl" />
  );
}

const ROW =
  'card flex items-center gap-3 p-3 transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-accent';

/** A moment or milestone; it opens the entry's screen. */
function EntryRow({ entry, thumbs }: { entry: Entry; thumbs: SignedUrls }) {
  const { t } = useTranslation();
  const date = (iso: string) => formatDate(dateFromIso(iso), 'long', numberLocale());
  if (entry.kind === 'milestone') {
    const milestone = entry.milestone;
    const name = milestone.title ?? t(milestoneKindKey(milestone.kind));
    return (
      <Link to={`/milestones/${milestone.id}`} className={ROW}>
        <Cover photos={milestone.photos} thumbs={thumbs} icon="star" />
        <div className="min-w-0">
          <p className="truncate font-semibold text-ink">{name}</p>
          <p className="text-sm text-muted">{date(milestone.happenedOn)}</p>
          {milestone.note ? (
            <p className="mt-0.5 line-clamp-2 text-sm text-muted">{milestone.note}</p>
          ) : null}
        </div>
      </Link>
    );
  }
  const moment = entry.moment;
  return (
    <Link to={`/moments/${moment.id}`} className={ROW}>
      <Cover photos={moment.photos} thumbs={thumbs} icon="heart" />
      <div className="min-w-0">
        <p className="truncate font-semibold text-ink">{moment.title}</p>
        <p className="text-sm text-muted">
          {moment.endedOn
            ? t('story.range', { from: date(moment.happenedOn), to: date(moment.endedOn) })
            : date(moment.happenedOn)}
        </p>
        {moment.photos.length > 0 ? (
          <p className="text-xs text-muted">
            {t('web.story.photos', { count: moment.photos.length })}
          </p>
        ) : null}
      </div>
    </Link>
  );
}

/** "Add milestone" or "Add moment" in a chapter, starting on the chapter's first day. */
function AddHere({ to, label, icon }: { to: string; label: string; icon: 'star' | 'heart' }) {
  return (
    <Link
      to={to}
      aria-label={label}
      title={label}
      className="flex h-10 w-10 items-center justify-center rounded-full bg-tint text-accent transition-colors hover:bg-accent hover:text-white"
    >
      <span className="relative">
        <Icon name={icon} className="h-5 w-5" />
        <Icon name="plus" className="absolute -right-2 -bottom-2 h-3.5 w-3.5" />
      </span>
    </Link>
  );
}

function entryKey(entry: Entry): string {
  return entry.kind === 'moment' ? entry.moment.id : entry.milestone.id;
}

export function StoryPage() {
  const { t } = useTranslation();
  const state = useCoupleData();
  const data = state.status === 'ready' ? state.data : null;
  const thumbs = useSignedUrls(
    MEDIA_BUCKET,
    data
      ? [...data.moments, ...data.milestones].flatMap((entry) =>
          entry.photos[0] ? [entry.photos[0].thumbKey] : [],
        )
      : [],
  );
  if (state.status !== 'ready') return <StatusView state={state} />;

  const story = buildStory(
    state.data.chapters,
    state.data.milestones,
    localToday(),
    state.data.moments,
  );
  const chapters = [...story.chapters].reverse();
  const date = (iso: string) => formatDate(dateFromIso(iso), 'long', numberLocale());

  return (
    // Bottom space so the last entry clears the "+" button.
    <div className="flex flex-col gap-5 pb-20">
      <AddMenu />
      <header>
        <h1 className="font-display text-4xl font-bold text-ink">{t('story.title')}</h1>
      </header>
      {chapters.length === 0 && story.beforeEntries.length === 0 ? (
        <p className="text-muted">{t('story.empty')}</p>
      ) : null}
      <ol className="relative flex flex-col gap-6 border-l-2 border-line pl-5">
        {chapters.map(({ chapter, endsOn, isCurrent, entries }, index) => {
          const name = chapter.title ?? t(chapterKindKey(chapter.kind));
          return (
            <li key={chapter.id} className="relative">
              <span
                className={`absolute top-4 -left-[1.95rem] h-4 w-4 rounded-full border-2 border-accent ${isCurrent ? 'bg-accent' : 'bg-white'}`}
                aria-hidden="true"
              />
              <FadeIn delay={Math.min(index, 4) * 0.05}>
                <div
                  className={`card flex items-start gap-3 px-5 py-4 ${isCurrent ? 'ring-2 ring-accent/60' : ''}`}
                >
                  <Link
                    to={`/story/chapters/${chapter.id}`}
                    aria-label={t('web.story.editChapter', { name })}
                    className="min-w-0 flex-1 rounded-xl focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <span className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-2xl font-semibold text-ink">{name}</h2>
                      {isCurrent ? (
                        <span className="rounded-full bg-accent px-3 py-0.5 text-xs font-semibold text-white">
                          {t('story.now')}
                        </span>
                      ) : null}
                    </span>
                    <span className="block text-sm text-muted">
                      {endsOn
                        ? t('story.range', { from: date(chapter.startedOn), to: date(endsOn) })
                        : t('story.since', { date: date(chapter.startedOn) })}
                    </span>
                  </Link>
                  <div className="flex shrink-0 gap-2">
                    <AddHere
                      to={`/milestones/new?date=${chapter.startedOn}`}
                      label={t('story.addMilestoneHere')}
                      icon="star"
                    />
                    <AddHere
                      to={`/moments/new?date=${chapter.startedOn}`}
                      label={t('story.addMomentHere')}
                      icon="heart"
                    />
                  </div>
                </div>
                <div className="mt-3 flex flex-col gap-2.5">
                  {entries.length === 0 ? (
                    <p className="px-1 text-sm text-muted">{t('story.emptyChapter')}</p>
                  ) : null}
                  {entries.map((entry) => (
                    <EntryRow key={entryKey(entry)} entry={entry} thumbs={thumbs} />
                  ))}
                </div>
              </FadeIn>
            </li>
          );
        })}
        {story.beforeEntries.length > 0 ? (
          <li className="relative">
            <span
              className="absolute top-1 -left-[1.95rem] h-4 w-4 rounded-full border-2 border-muted bg-white"
              aria-hidden="true"
            />
            {chapters.length > 0 ? (
              <h2 className="text-sm font-semibold text-muted">{t('story.before')}</h2>
            ) : null}
            <div className="mt-3 flex flex-col gap-2.5">
              {story.beforeEntries.map((entry) => (
                <EntryRow key={entryKey(entry)} entry={entry} thumbs={thumbs} />
              ))}
            </div>
          </li>
        ) : null}
      </ol>
    </div>
  );
}
