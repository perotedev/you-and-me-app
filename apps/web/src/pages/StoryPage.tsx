import { useTranslation } from 'react-i18next';
import {
  buildStory,
  chapterKindKey,
  formatDate,
  localToday,
  milestoneKindKey,
  type StoryEntry,
} from 'shared';

import type { Couple } from '@/auth/AuthProvider';
import { FadeIn } from '@/components/bits/FadeIn';
import { Icon } from '@/components/icons';
import { Photo } from '@/components/Photo';
import { usePhotoViewer } from '@/components/PhotoViewer';
import { StatusView } from '@/components/StatusView';
import type { Milestone, Moment, Photo as StoryPhoto } from '@/data/story';
import { useCoupleData } from '@/data/useCoupleData';
import { useSignedUrls, type SignedUrls } from '@/data/useSignedUrls';
import { dateFromIso } from '@/lib/dates';
import { numberLocale } from '@/i18n';

const MEDIA_BUCKET = 'media';

type Entry = StoryEntry<Milestone, Moment>;
type OpenPhotos = (photos: StoryPhoto[], index: number) => void;

/** A row's photo, as a button that opens the entry's photos in the viewer. */
function Cover({
  photos,
  thumbs,
  name,
  icon,
  onOpen,
}: {
  photos: StoryPhoto[];
  thumbs: SignedUrls;
  name: string;
  icon: 'star' | 'heart';
  onOpen: OpenPhotos;
}) {
  const { t } = useTranslation();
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
    <button
      type="button"
      onClick={() => onOpen(photos, 0)}
      aria-label={t('gallery.openEntry', { name })}
      className="shrink-0 rounded-2xl transition-transform hover:scale-105"
    >
      <Photo src={url} failed={thumbs.ready && !url} className="h-14 w-14 rounded-2xl" />
    </button>
  );
}

function EntryRow({
  entry,
  thumbs,
  onOpen,
}: {
  entry: Entry;
  thumbs: SignedUrls;
  onOpen: OpenPhotos;
}) {
  const { t } = useTranslation();
  const date = (iso: string) => formatDate(dateFromIso(iso), 'long', numberLocale());
  if (entry.kind === 'milestone') {
    const milestone = entry.milestone;
    const name = milestone.title ?? t(milestoneKindKey(milestone.kind));
    return (
      <div className="card flex items-center gap-3 p-3">
        <Cover photos={milestone.photos} thumbs={thumbs} name={name} icon="star" onOpen={onOpen} />
        <div className="min-w-0">
          <p className="truncate font-semibold text-ink">{name}</p>
          <p className="text-sm text-muted">{date(milestone.happenedOn)}</p>
          {milestone.note ? <p className="mt-0.5 text-sm text-muted">{milestone.note}</p> : null}
        </div>
      </div>
    );
  }
  const moment = entry.moment;
  return (
    <div className="card flex items-center gap-3 p-3">
      <Cover
        photos={moment.photos}
        thumbs={thumbs}
        name={moment.title}
        icon="heart"
        onOpen={onOpen}
      />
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
    </div>
  );
}

export function StoryPage({ couple }: { couple: Couple }) {
  const { t } = useTranslation();
  const state = useCoupleData(couple.id);
  const data = state.status === 'ready' ? state.data : null;
  const viewer = usePhotoViewer(data);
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
    <div className="flex flex-col gap-5">
      {viewer.element}
      <header>
        <h1 className="font-display text-4xl font-bold text-ink">{t('story.title')}</h1>
      </header>
      {chapters.length === 0 && story.beforeEntries.length === 0 ? (
        <p className="text-muted">{t('web.story.empty')}</p>
      ) : null}
      <ol className="relative flex flex-col gap-6 border-l-2 border-line pl-5">
        {chapters.map(({ chapter, endsOn, isCurrent, entries }, index) => (
          <li key={chapter.id} className="relative">
            <span
              className={`absolute top-4 -left-[1.95rem] h-4 w-4 rounded-full border-2 border-accent ${isCurrent ? 'bg-accent' : 'bg-white'}`}
              aria-hidden="true"
            />
            <FadeIn delay={Math.min(index, 4) * 0.05}>
              <div className={`card px-5 py-4 ${isCurrent ? 'ring-2 ring-accent/60' : ''}`}>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-2xl font-semibold text-ink">
                    {chapter.title ?? t(chapterKindKey(chapter.kind))}
                  </h2>
                  {isCurrent ? (
                    <span className="rounded-full bg-accent px-3 py-0.5 text-xs font-semibold text-white">
                      {t('story.now')}
                    </span>
                  ) : null}
                </div>
                <p className="text-sm text-muted">
                  {endsOn
                    ? t('story.range', { from: date(chapter.startedOn), to: date(endsOn) })
                    : t('story.since', { date: date(chapter.startedOn) })}
                </p>
              </div>
              <div className="mt-3 flex flex-col gap-2.5">
                {entries.map((entry) => (
                  <EntryRow
                    key={entry.kind === 'moment' ? entry.moment.id : entry.milestone.id}
                    entry={entry}
                    thumbs={thumbs}
                    onOpen={viewer.open}
                  />
                ))}
              </div>
            </FadeIn>
          </li>
        ))}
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
                <EntryRow
                  key={entry.kind === 'moment' ? entry.moment.id : entry.milestone.id}
                  entry={entry}
                  thumbs={thumbs}
                  onOpen={viewer.open}
                />
              ))}
            </div>
          </li>
        ) : null}
      </ol>
    </div>
  );
}
