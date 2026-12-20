import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import {
  availableMilestoneKinds,
  earliestPhotoDay,
  groupPhotos,
  localToday,
  matchesName,
  milestoneKindKey,
  photoDay,
  QUICK_ADD_MAX_PHOTOS,
  suggestDestinations,
  type PhotoTarget,
  type StoryEntry,
} from 'shared';

import type { Couple } from '@/auth/AuthProvider';
import { Icon } from '@/components/icons';
import { Screen, STORY_PATH } from '@/components/Screen';
import { StatusView } from '@/components/StatusView';
import { entryInfo } from '@/data/photoInfo';
import type { CoupleData, Milestone, Moment } from '@/data/story';
import { useCoupleData, useCoupleReload } from '@/data/useCoupleData';
import { createMilestone, createMoment } from '@/data/write';
import { numberLocale } from '@/i18n';
import { usePhotoUploads } from '@/media/usePhotoUploads';
import { AddPhotoButton, PhotoUploadList } from '@/photos/PhotoUploadList';
import { takePendingPhotos } from '@/quickAdd/pending';
import { SplitStep } from '@/quickAdd/SplitStep';

import { MilestoneForm } from './MilestoneFormPage';
import { MomentForm } from './MomentFormPage';

type Entry = StoryEntry<Milestone, Moment>;
type Step = 'empty' | 'choose' | 'other' | 'newMoment' | 'newMilestone' | 'split' | 'uploading';

/** Where the photos went, once the upload has started. */
interface Sending {
  target: PhotoTarget;
  /** Created in this flow: kept even when some photos are not stored. */
  created: boolean;
  /** The moment's title or the milestone's name, shown while the photos are sent. */
  name: string;
}

const SEARCH_FIELD = 'quick-add-search';
const STEP = {
  choose: 'choose',
  other: 'other',
  newMoment: 'newMoment',
  newMilestone: 'newMilestone',
  split: 'split',
} as const satisfies Record<string, Step>;

const pathOf = (target: PhotoTarget) =>
  'momentId' in target ? `/moments/${target.momentId}` : `/milestones/${target.milestoneId}`;

const targetOf = (entry: Entry): PhotoTarget =>
  entry.kind === 'moment' ? { momentId: entry.moment.id } : { milestoneId: entry.milestone.id };

function QuickAdd({
  couple,
  data,
  onSending,
}: {
  couple: Couple;
  data: CoupleData;
  /** Tells the screen that the photos are being sent, so its title can say so. */
  onSending: (sending: boolean) => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { reload } = useCoupleReload();
  const uploads = usePhotoUploads();
  // The photos picked by the "+" that opened this screen, handed over once.
  const [initialFiles] = useState(takePendingPhotos);
  const [step, setStep] = useState<Step>(initialFiles.length > 0 ? 'choose' : 'empty');
  const [query, setQuery] = useState('');
  const [sending, setSending] = useState<Sending | null>(null);
  const started = useRef(false);

  function pick(files: File[]) {
    setStep(STEP.choose);
    void uploads.pick(files, QUICK_ADD_MAX_PHOTOS);
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (initialFiles.length > 0) void uploads.pick(initialFiles, QUICK_ADD_MAX_PHOTOS);
    // Runs once: the picked files are prepared a single time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function leave() {
    const index = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (index > 0) void navigate(-1);
    else void navigate('/', { replace: true });
  }

  // Removing every picked photo before sending ends the quick add. The list starts empty
  // while the files are read, so only a list that had photos counts.
  const count = uploads.items.length;
  const hadPhotos = useRef(false);
  useEffect(() => {
    if (count > 0) hadPhotos.current = true;
    else if (hadPhotos.current && step !== 'uploading') leave();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, count]);

  const days = uploads.items.map((item) => photoDay(item.takenAt));
  const preparing = uploads.items.some((item) => item.status === 'preparing');
  const preparedCount = uploads.items.filter((item) => item.status !== 'preparing').length;
  // Grouping needs only the date and place read at pick time, so it shows while preparing.
  const groupCount = groupPhotos(uploads.items).length;
  const suggestions = suggestDestinations(days, data.moments, data.milestones);
  const everything = [
    ...data.moments.map<Entry>((moment) => ({ kind: 'moment', moment })),
    ...data.milestones.map<Entry>((milestone) => ({ kind: 'milestone', milestone })),
  ].sort((a, b) => {
    const left = a.kind === 'moment' ? a.moment : a.milestone;
    const right = b.kind === 'moment' ? b.moment : b.milestone;
    return (
      right.happenedOn.localeCompare(left.happenedOn) ||
      right.createdAt.localeCompare(left.createdAt)
    );
  });

  const infoOf = (entry: Entry) =>
    entryInfo(
      entry.kind === 'moment'
        ? { kind: 'moment', id: entry.moment.id }
        : { kind: 'milestone', id: entry.milestone.id },
      data,
      t,
      numberLocale(),
    );

  async function send(target: PhotoTarget, created: boolean, name: string) {
    setSending({ target, created, name });
    setStep('uploading');
    onSending(true);
    if (await uploads.upload(target)) {
      await reload(() => void navigate(pathOf(target), { replace: true }));
    }
  }

  function entryButton(entry: Entry) {
    const id = entry.kind === 'moment' ? entry.moment.id : entry.milestone.id;
    const info = infoOf(entry);
    const name = info?.title ?? '';
    const kindLabel = entry.kind === 'moment' ? t('quickAdd.moment') : t('quickAdd.milestone');
    return (
      <li key={`${entry.kind}-${id}`}>
        <button
          type="button"
          aria-label={t('quickAdd.addTo', { name })}
          disabled={preparing}
          onClick={() => void send(targetOf(entry), false, name)}
          className="card flex w-full items-center gap-3 p-3 text-left transition-colors hover:bg-tint disabled:opacity-60"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-tint text-accent">
            <Icon name={entry.kind === 'moment' ? 'calendar' : 'star'} />
          </span>
          <span className="flex flex-col">
            <span className="font-semibold text-ink">{name}</span>
            <span className="text-sm text-muted">{`${kindLabel} · ${info?.when ?? ''}`}</span>
          </span>
        </button>
      </li>
    );
  }

  const picked = (
    <PhotoUploadList
      items={uploads.items}
      onRemove={step === 'uploading' ? undefined : uploads.remove}
      onRetry={
        step === 'uploading' && sending && !uploads.busy
          ? () => void send(sending.target, sending.created, sending.name)
          : undefined
      }
    />
  );
  const backToChoices = (
    <button type="button" className="btn-soft" onClick={() => setStep(STEP.choose)}>
      {t('quickAdd.back')}
    </button>
  );

  if (step === 'empty') {
    return <AddPhotoButton className="btn" onPick={pick} />;
  }

  if (step === 'split') {
    return (
      <SplitStep
        couple={couple}
        data={data}
        items={uploads.items}
        busy={uploads.busy}
        upload={uploads.upload}
        remove={uploads.remove}
        onBack={() => setStep(STEP.choose)}
        onSending={onSending}
        onDone={() => void reload(() => void navigate(STORY_PATH, { replace: true }))}
      />
    );
  }

  if (step === 'other') {
    const found = everything.filter((entry) => matchesName(query, infoOf(entry)?.title ?? ''));
    return (
      <div className="flex flex-col gap-4">
        {picked}
        <label className="text-sm font-semibold text-ink" htmlFor={SEARCH_FIELD}>
          {t('quickAdd.search')}
        </label>
        <input
          id={SEARCH_FIELD}
          type="search"
          className="rounded-2xl border border-line bg-white px-4 py-3 text-ink outline-none focus:border-accent"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {found.length > 0 ? (
          <ul className="flex flex-col gap-2">{found.map(entryButton)}</ul>
        ) : (
          <p className="text-muted">{t('quickAdd.noResults')}</p>
        )}
        {backToChoices}
      </div>
    );
  }

  if (step === 'newMoment' || step === 'newMilestone') {
    const initialDate = earliestPhotoDay(days) ?? localToday();
    return (
      <div className="flex flex-col gap-4">
        {picked}
        {step === 'newMoment' ? (
          <MomentForm
            couple={couple}
            defaultDate={initialDate}
            onCancel={() => setStep(STEP.choose)}
            onCreate={async (values) => {
              const result = await createMoment(couple.id, values);
              if ('error' in result) return result.error;
              void send({ momentId: result.id }, true, values.title);
              return null;
            }}
          />
        ) : (
          <MilestoneForm
            couple={couple}
            kinds={availableMilestoneKinds(data.milestones.map((entry) => entry.kind))}
            defaultDate={initialDate}
            onCancel={() => setStep(STEP.choose)}
            onCreate={async (values) => {
              const result = await createMilestone(couple.id, values);
              if ('error' in result) return result.error;
              void send(
                { milestoneId: result.id },
                true,
                values.title ?? t(milestoneKindKey(values.kind)),
              );
              return null;
            }}
          />
        )}
      </div>
    );
  }

  if (step === 'uploading') {
    const failed = !uploads.busy && uploads.items.some((item) => item.status === 'failed');
    const done = uploads.items.filter((item) => item.status === 'done').length;
    const sent = uploads.items.reduce(
      (sum, item) =>
        sum + (item.status === 'done' ? 1 : item.status === 'uploading' ? item.progress : 0),
      0,
    );
    const percent = count > 0 ? Math.min(100, (sent / count) * 100) : 0;
    const name = sending?.name ?? '';
    const progressText = t('quickAdd.sending.progress', { done, total: count, name });
    return (
      <div className="flex flex-col gap-4">
        <div className="card flex flex-col gap-3 p-4">
          <div
            role="progressbar"
            aria-label={t('quickAdd.sending.title')}
            aria-valuemin={0}
            aria-valuemax={count}
            aria-valuenow={done}
            aria-valuetext={progressText}
            className="h-2 w-full overflow-hidden rounded-full bg-ink/10"
          >
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-300 motion-reduce:transition-none"
              style={{ width: `${percent}%` }}
            />
          </div>
          <p className="text-sm text-ink" aria-live="polite">
            {progressText}
          </p>
          {failed ? null : (
            <p className="text-sm text-muted">{t('quickAdd.sending.hint', { name })}</p>
          )}
        </div>
        {failed ? (
          <p role="alert" className="text-sm font-semibold text-accent">
            {sending?.created
              ? 'momentId' in sending.target
                ? t('media.notStored')
                : t('media.notStoredMilestone')
              : t('quickAdd.sending.failed')}
          </p>
        ) : null}
        {picked}
        {failed && sending ? (
          <button
            type="button"
            className="btn-soft"
            onClick={() =>
              void reload(() => void navigate(pathOf(sending.target), { replace: true }))
            }
          >
            {t('quickAdd.sending.open', { name })}
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {picked}
      {preparing ? (
        <p role="status" className="text-sm text-muted">
          {t('quickAdd.preparingCount', { done: preparedCount, total: count })}
        </p>
      ) : null}
      {groupCount > 1 ? (
        <button type="button" className="btn" onClick={() => setStep(STEP.split)}>
          {t('quickAdd.split.action', { count: groupCount })}
        </button>
      ) : null}
      {suggestions.length > 0 ? (
        <section className="flex flex-col gap-2" aria-labelledby="quick-add-suggested">
          <h2 id="quick-add-suggested" className="text-sm font-semibold text-muted">
            {t('quickAdd.suggested')}
          </h2>
          <ul className="flex flex-col gap-2">{suggestions.map(entryButton)}</ul>
        </section>
      ) : null}
      <button
        type="button"
        className={groupCount > 1 ? 'btn-soft' : 'btn'}
        disabled={preparing}
        onClick={() => setStep(STEP.newMoment)}
      >
        {t('quickAdd.newMoment')}
      </button>
      <button
        type="button"
        className="btn-soft"
        disabled={preparing}
        onClick={() => setStep(STEP.newMilestone)}
      >
        {t('quickAdd.newMilestone')}
      </button>
      <button
        type="button"
        className="btn-soft"
        disabled={preparing}
        onClick={() => setStep(STEP.other)}
      >
        {t('quickAdd.other')}
      </button>
    </div>
  );
}

/** `/add`: photos first, then where they go. Nothing is stored before a destination. */
export function QuickAddPage({ couple }: { couple: Couple }) {
  const { t } = useTranslation();
  const state = useCoupleData();
  const [sending, setSending] = useState(false);
  return (
    <Screen title={sending ? t('quickAdd.sending.title') : t('quickAdd.title')}>
      {state.status === 'ready' ? (
        <QuickAdd couple={couple} data={state.data} onSending={setSending} />
      ) : (
        <StatusView state={state} />
      )}
    </Screen>
  );
}
