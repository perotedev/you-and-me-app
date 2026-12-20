import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatDate, milestoneKindKey, type StoryEntry } from 'shared';

import { Icon } from '@/components/icons';
import { Photo } from '@/components/Photo';
import type { Milestone, Moment, Photo as StoryPhoto } from '@/data/story';
import type { SignedUrls } from '@/data/useSignedUrls';
import { numberLocale } from '@/i18n';
import { dateFromIso } from '@/lib/dates';

export type Entry = StoryEntry<Milestone, Moment>;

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
export function EntryRow({ entry, thumbs }: { entry: Entry; thumbs: SignedUrls }) {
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
