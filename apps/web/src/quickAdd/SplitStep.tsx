import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  formatDate,
  groupPhotos,
  joinWithPrevious,
  localToday,
  momentFormErrorKey,
  momentSchema,
  photoDay,
  suggestDestinations,
  type MomentErrorKey,
  type MomentValues,
  type PhotoGroup,
  type PhotoTarget,
  type StoryEntry,
} from 'shared';

import type { Couple } from '@/auth/AuthProvider';
import { entryInfo } from '@/data/photoInfo';
import type { CoupleData, Milestone, Moment } from '@/data/story';
import { createMoment } from '@/data/write';
import { appLocale, numberLocale } from '@/i18n';
import { dateFromIso } from '@/lib/dates';
import { hasRoomFor } from '@/media/upload';
import type { UploadItem } from '@/media/usePhotoUploads';

type Entry = StoryEntry<Milestone, Moment>;

/** How many thumbnails a group shows before the "+N" tile. */
const STRIP_SIZE = 6;
const LONG = 'long';

/** What the member chose for one group, kept by group id. */
interface GroupChoice {
  title: string;
  /** True to add the photos to the group's matching entry instead of a new moment. */
  useExisting: boolean;
  leftOut: boolean;
}

const emptyChoice: GroupChoice = { title: '', useExisting: false, leftOut: false };

/** `record` without the entry `id`. */
const without = <T,>(record: Record<string, T>, id: string): Record<string, T> =>
  Object.fromEntries(Object.entries(record).filter(([key]) => key !== id));

const targetOf = (entry: Entry): PhotoTarget =>
  entry.kind === 'moment' ? { momentId: entry.moment.id } : { milestoneId: entry.milestone.id };

/**
 * The picked photos split into suggested moments (one per day, or per place within a day),
 * reviewed by the member, then created and uploaded group by group, oldest first. Grouping
 * runs in the browser; the place a photo was taken never leaves it.
 */
export function SplitStep({
  couple,
  data,
  items,
  busy,
  upload,
  remove,
  onBack,
  onDone,
  onSending,
}: {
  couple: Couple;
  data: CoupleData;
  items: UploadItem[];
  busy: boolean;
  upload: (target: PhotoTarget, keys: readonly string[]) => Promise<boolean>;
  remove: (key: string) => void;
  /** Back to the destination choice, with every photo still picked. */
  onBack: () => void;
  /** Every kept photo is stored. */
  onDone: () => void;
  /** Tells the screen that the photos are being sent, so its title can say so. */
  onSending: (sending: boolean) => void;
}) {
  const { t } = useTranslation();
  const [groups, setGroups] = useState<PhotoGroup[]>(() => groupPhotos(items));
  const [choices, setChoices] = useState<Record<string, GroupChoice>>({});
  const [titleErrors, setTitleErrors] = useState<Record<string, MomentErrorKey>>({});
  // The moment created for a group, so a retry never creates it twice.
  const [created, setCreated] = useState<Record<string, string>>({});
  const [failedGroups, setFailedGroups] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // After the first save, the groups are fixed: only a retry of what failed is offered.
  const [started, setStarted] = useState(false);

  const byKey = new Map(items.map((item) => [item.key, item]));
  const choiceOf = (id: string) => choices[id] ?? emptyChoice;
  const setChoice = (id: string, changes: Partial<GroupChoice>) =>
    setChoices((current) => ({
      ...current,
      [id]: { ...(current[id] ?? emptyChoice), ...changes },
    }));
  const clearTitleError = (id: string) => setTitleErrors((current) => without(current, id));

  /** The best existing moment or milestone on the group's days, if any. */
  function matchOf(group: PhotoGroup): Entry | null {
    if (group.firstDay === null) return null;
    const days = group.keys.map((key) => photoDay(byKey.get(key)?.takenAt));
    return suggestDestinations(days, data.moments, data.milestones, 1)[0] ?? null;
  }

  const nameOf = (entry: Entry) =>
    entryInfo(
      entry.kind === 'moment'
        ? { kind: 'moment', id: entry.moment.id }
        : { kind: 'milestone', id: entry.milestone.id },
      data,
      t,
      numberLocale(),
    )?.title ?? '';

  // Groups whose photos were all removed disappear.
  const shown = groups
    .map((group) => ({ ...group, keys: group.keys.filter((key) => byKey.has(key)) }))
    .filter((group) => group.keys.length > 0);
  const kept = shown.filter((group) => !choiceOf(group.id).leftOut);
  const keptKeys = kept.flatMap((group) => group.keys);
  const preparing = keptKeys.some((key) => byKey.get(key)?.status === 'preparing');

  function join(id: string) {
    setGroups(joinWithPrevious(shown, id));
    setChoices((current) => without(current, id));
    clearTitleError(id);
  }

  /** The values of a group's new moment, or the error to show on its title. */
  function momentValues(group: PhotoGroup): MomentValues | MomentErrorKey {
    const firstDay = group.firstDay ?? localToday();
    const parsed = momentSchema.safeParse({
      title: choiceOf(group.id).title,
      happenedOn: firstDay,
      endedOn: group.lastDay && group.lastDay !== firstDay ? group.lastDay : null,
      place: null,
      description: null,
      language: appLocale(),
    });
    if (parsed.success) return parsed.data;
    return momentFormErrorKey(parsed.error.issues[0]?.message);
  }

  async function save() {
    setError(null);
    // 1. Every new moment needs a valid title before anything is created.
    const values = new Map<string, MomentValues>();
    const errors: Record<string, MomentErrorKey> = {};
    for (const group of kept) {
      if (created[group.id] || (choiceOf(group.id).useExisting && matchOf(group))) continue;
      const result = momentValues(group);
      if (typeof result === 'string') errors[group.id] = result;
      else values.set(group.id, result);
    }
    setTitleErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    onSending(true);
    try {
      // 2. Room for every photo not yet reserved, before creating anything.
      let bytes = 0;
      for (const key of keptKeys) {
        const item = byKey.get(key);
        if (item?.prepared && item.status !== 'done' && !item.session) {
          bytes += item.prepared.info.byteSize + item.prepared.info.thumbByteSize;
        }
      }
      if (bytes > 0 && (await hasRoomFor(couple.id, bytes)) === false) {
        setError(t('media.errors.quotaExceeded'));
        return;
      }

      // 3. Group by group, oldest first: create its moment once, then upload its photos.
      setStarted(true);
      const failed: string[] = [];
      const done = { ...created };
      for (const group of kept) {
        const match = matchOf(group);
        let target: PhotoTarget;
        const existing = done[group.id];
        const newValues = values.get(group.id);
        if (existing) {
          target = { momentId: existing };
        } else if (choiceOf(group.id).useExisting && match) {
          target = targetOf(match);
        } else if (newValues) {
          const result = await createMoment(couple.id, newValues);
          if ('error' in result) {
            failed.push(group.id);
            continue;
          }
          done[group.id] = result.id;
          setCreated({ ...done });
          target = { momentId: result.id };
        } else {
          failed.push(group.id);
          continue;
        }
        if (!(await upload(target, group.keys))) failed.push(group.id);
      }
      setFailedGroups(failed);
      if (failed.length === 0) onDone();
    } finally {
      setSaving(false);
      onSending(false);
    }
  }

  function when(group: PhotoGroup): string {
    if (group.firstDay === null) return t('quickAdd.split.noDate');
    const date = (iso: string) => formatDate(dateFromIso(iso), LONG, numberLocale());
    return group.lastDay && group.lastDay !== group.firstDay
      ? t('moments.range', { from: date(group.firstDay), to: date(group.lastDay) })
      : date(group.firstDay);
  }

  function status(group: PhotoGroup): string | null {
    if (!started) return null;
    const groupItems = group.keys.flatMap((key) => byKey.get(key) ?? []);
    const stored = groupItems.filter((item) => item.status === 'done').length;
    if (stored === groupItems.length) return t('quickAdd.split.stored');
    if (failedGroups.includes(group.id) && !saving) return t('quickAdd.split.failed');
    return t('quickAdd.split.uploading', { done: stored, total: groupItems.length });
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted">{t('quickAdd.split.intro')}</p>
      <ol className="flex flex-col gap-3">
        {shown.map((group, index) => {
          const choice = choiceOf(group.id);
          const match = matchOf(group);
          const toExisting = choice.useExisting && match !== null;
          const groupStatus = status(group);
          const editable = !started;
          const titleId = `split-title-${group.id}`;
          const strip = group.keys.slice(0, STRIP_SIZE);
          const more = group.keys.length - strip.length;
          const titleError = titleErrors[group.id];
          return (
            <li
              key={group.id}
              className={`card flex flex-col gap-3 p-4 ${choice.leftOut ? 'opacity-60' : ''}`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-semibold text-ink">{when(group)}</h2>
                <span className="text-sm text-muted">
                  {t('moments.photoCount', { count: group.keys.length })}
                </span>
              </div>
              <ul className="grid grid-cols-6 gap-1">
                {strip.map((key, photoIndex) => {
                  const url = byKey.get(key)?.previewUrl;
                  const label = t('web.media.photoNumber', { number: photoIndex + 1 });
                  return (
                    <li
                      key={key}
                      className="relative aspect-square overflow-hidden rounded-lg bg-tint"
                    >
                      {url ? (
                        <img src={url} alt={label} className="h-full w-full object-cover" />
                      ) : (
                        <div
                          className="skeleton absolute inset-0"
                          role="img"
                          aria-label={t('media.loading')}
                        />
                      )}
                      {editable ? (
                        <button
                          type="button"
                          onClick={() => remove(key)}
                          aria-label={`${t('media.remove')}: ${label}`}
                          className="absolute top-0.5 right-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/55 text-xs font-bold text-white"
                        >
                          {REMOVE_MARK}
                        </button>
                      ) : null}
                    </li>
                  );
                })}
                {more > 0 ? (
                  <li className="flex aspect-square items-center justify-center rounded-lg bg-tint text-sm font-semibold text-accent">
                    {t('quickAdd.split.more', { count: more })}
                  </li>
                ) : null}
              </ul>
              {choice.leftOut ? (
                <p className="text-sm text-muted">{t('quickAdd.split.leftOutHint')}</p>
              ) : (
                <>
                  {match ? (
                    <div className="flex flex-wrap gap-2" role="radiogroup">
                      <button
                        type="button"
                        role="radio"
                        aria-checked={!toExisting}
                        disabled={!editable}
                        onClick={() => setChoice(group.id, { useExisting: false })}
                        className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${toExisting ? 'border-line text-ink' : 'border-accent bg-tint text-accent'}`}
                      >
                        {t('quickAdd.split.newMoment')}
                      </button>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={toExisting}
                        disabled={!editable}
                        onClick={() => setChoice(group.id, { useExisting: true })}
                        className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${toExisting ? 'border-accent bg-tint text-accent' : 'border-line text-ink'}`}
                      >
                        {t('quickAdd.addTo', { name: nameOf(match) })}
                      </button>
                    </div>
                  ) : null}
                  {toExisting ? null : (
                    <div className="flex flex-col gap-1">
                      <label className="text-sm font-semibold text-ink" htmlFor={titleId}>
                        {t('quickAdd.split.titleLabel')}
                      </label>
                      <input
                        id={titleId}
                        className={`rounded-2xl border bg-white px-4 py-3 text-ink outline-none focus:border-accent ${titleError ? 'border-accent' : 'border-line'}`}
                        value={choice.title}
                        disabled={!editable || Boolean(created[group.id])}
                        aria-invalid={Boolean(titleError)}
                        onChange={(event) => {
                          setChoice(group.id, { title: event.target.value });
                          clearTitleError(group.id);
                        }}
                      />
                      {titleError ? (
                        <p className="text-sm font-semibold text-accent">{t(titleError)}</p>
                      ) : null}
                    </div>
                  )}
                </>
              )}
              {groupStatus ? (
                <p
                  role="status"
                  className={`text-sm ${failedGroups.includes(group.id) && !saving ? 'font-semibold text-accent' : 'text-muted'}`}
                >
                  {groupStatus}
                </p>
              ) : null}
              {editable ? (
                <div className="flex flex-wrap gap-4">
                  {index > 0 ? (
                    <button
                      type="button"
                      className="text-sm font-semibold text-accent"
                      onClick={() => join(group.id)}
                    >
                      {t('quickAdd.split.join')}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="text-sm font-semibold text-accent"
                    onClick={() => setChoice(group.id, { leftOut: !choice.leftOut })}
                  >
                    {choice.leftOut ? t('quickAdd.split.include') : t('quickAdd.split.leaveOut')}
                  </button>
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
      {preparing ? <p className="text-sm text-muted">{t('media.preparing')}</p> : null}
      {error ? (
        <p role="alert" className="text-sm font-semibold text-accent">
          {error}
        </p>
      ) : null}
      <button
        type="button"
        className="btn disabled:opacity-60"
        disabled={kept.length === 0 || preparing || saving || busy}
        aria-busy={saving || busy}
        onClick={() => void save()}
      >
        {started ? t('media.retryAll') : t('quickAdd.split.save', { count: kept.length })}
      </button>
      {started ? null : (
        <button type="button" className="btn-soft" onClick={onBack}>
          {t('quickAdd.back')}
        </button>
      )}
    </div>
  );
}

const REMOVE_MARK = '×';
