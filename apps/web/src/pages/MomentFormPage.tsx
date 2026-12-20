import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import {
  initialEntryDate,
  MAX_PHOTOS_PER_UPLOAD,
  MOMENT_DESCRIPTION_MAX_LENGTH,
  MOMENT_PLACE_MAX_LENGTH,
  MOMENT_TITLE_MAX_LENGTH,
  momentFormErrorKey,
  momentSchema,
  type AppLocale,
  type MomentErrorKey,
  type MomentValues,
} from 'shared';

import type { Couple } from '@/auth/AuthProvider';
import { DateField, LanguageSelect, Switch, TextArea, TextField } from '@/components/form/fields';
import { FormButtons } from '@/components/form/FormButtons';
import { DATE_PARAM, GoneView, Screen, useBack } from '@/components/Screen';
import { StatusView } from '@/components/StatusView';
import type { Moment } from '@/data/story';
import { useCoupleData, useCoupleReload } from '@/data/useCoupleData';
import { createMoment, updateMoment } from '@/data/write';
import { appLocale } from '@/i18n';
import { usePhotoUploads } from '@/media/usePhotoUploads';
import { AddPhotoButton, PhotoUploadList } from '@/photos/PhotoUploadList';

type Field = 'title' | 'happenedOn' | 'endedOn' | 'place' | 'description';
type FieldErrors = Partial<Record<Field, MomentErrorKey>>;
const FIELDS: ReadonlySet<string> = new Set<Field>([
  'title',
  'happenedOn',
  'endedOn',
  'place',
  'description',
]);

export function MomentForm({
  couple,
  moment,
  defaultDate,
  onCreate,
  onCancel,
}: {
  couple: Couple;
  moment?: Moment;
  defaultDate: string;
  /** Saves a new moment elsewhere (the quick add); returns an error to show, or null. */
  onCreate?: (values: MomentValues) => Promise<MomentErrorKey | null>;
  onCancel?: () => void;
}) {
  const { t } = useTranslation();
  const goBack = useBack();
  const back = onCancel ?? goBack;
  const navigate = useNavigate();
  const { reload } = useCoupleReload();
  const [title, setTitle] = useState(moment?.title ?? '');
  const [happenedOn, setHappenedOn] = useState(moment?.happenedOn ?? defaultDate);
  const [isPeriod, setIsPeriod] = useState(Boolean(moment?.endedOn));
  const [endedOn, setEndedOn] = useState(moment?.endedOn ?? moment?.happenedOn ?? defaultDate);
  const [place, setPlace] = useState(moment?.place ?? '');
  const [description, setDescription] = useState(moment?.description ?? '');
  const [language, setLanguage] = useState<AppLocale>(moment?.language ?? appLocale());
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<MomentErrorKey | 'moments.notFound' | null>(null);
  const [busy, setBusy] = useState(false);
  const uploads = usePhotoUploads();
  // Set when the new moment was saved but some photos were not stored.
  const [savedId, setSavedId] = useState<string | null>(null);
  const preparing = uploads.items.some((item) => item.status === 'preparing');

  /** Sends the photos to the new moment, then opens it; otherwise offers a retry. */
  async function sendPhotos(momentId: string) {
    if (uploads.items.length > 0 && !(await uploads.upload({ momentId }))) {
      setSavedId(momentId);
      setBusy(false);
      return;
    }
    // The new moment's screen takes the form's place, so Back returns to where it began.
    await reload(() => void navigate(`/moments/${momentId}`, { replace: true }));
  }

  async function retry() {
    if (!savedId) return;
    setBusy(true);
    await sendPhotos(savedId);
  }

  function openSaved() {
    if (savedId) void reload(() => void navigate(`/moments/${savedId}`, { replace: true }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    const parsed = momentSchema.safeParse({
      title,
      happenedOn,
      endedOn: isPeriod ? endedOn : null,
      place,
      description,
      language,
    });
    if (!parsed.success) {
      const errors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0]);
        if (FIELDS.has(field) && !errors[field as Field]) {
          errors[field as Field] = momentFormErrorKey(issue.message);
        } else if (!FIELDS.has(field)) setError(momentFormErrorKey(issue.message));
      }
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setBusy(true);
    if (moment) {
      const result = await updateMoment(moment.id, parsed.data);
      if (result) {
        setBusy(false);
        setError(result);
        return;
      }
      await reload();
      back();
      return;
    }
    if (onCreate) {
      const refused = await onCreate(parsed.data);
      setBusy(false);
      setError(refused);
      return;
    }
    const created = await createMoment(couple.id, parsed.data);
    if ('error' in created) {
      setBusy(false);
      setError(created.error);
      return;
    }
    await sendPhotos(created.id);
  }

  const message = (key: MomentErrorKey | undefined) => (key ? t(key) : null);

  return (
    <form
      className="card flex flex-col gap-5 p-5"
      onSubmit={(event) => void submit(event)}
      noValidate
    >
      <TextField
        label={t('moments.form.titleLabel')}
        value={title}
        onChange={setTitle}
        max={MOMENT_TITLE_MAX_LENGTH}
        error={message(fieldErrors.title)}
        autoFocus={!moment}
      />
      <Switch label={t('moments.form.periodToggle')} value={isPeriod} onChange={setIsPeriod} />
      <DateField
        label={isPeriod ? t('moments.form.startLabel') : t('moments.form.dateLabel')}
        value={happenedOn}
        onChange={setHappenedOn}
        error={message(fieldErrors.happenedOn)}
      />
      {isPeriod ? (
        <DateField
          label={t('moments.form.endLabel')}
          value={endedOn}
          onChange={setEndedOn}
          error={message(fieldErrors.endedOn)}
        />
      ) : null}
      <TextField
        label={t('moments.form.placeLabel')}
        value={place}
        onChange={setPlace}
        max={MOMENT_PLACE_MAX_LENGTH}
        error={message(fieldErrors.place)}
      />
      <TextArea
        label={t('moments.form.descriptionLabel')}
        value={description}
        onChange={setDescription}
        max={MOMENT_DESCRIPTION_MAX_LENGTH}
        error={message(fieldErrors.description)}
      />
      <LanguageSelect value={language} onChange={setLanguage} />
      {moment || onCreate ? null : (
        <section className="flex flex-col gap-3" aria-labelledby="new-moment-photos">
          <h2 id="new-moment-photos" className="text-sm font-semibold text-ink">
            {t('moments.detail.photos')}
          </h2>
          <PhotoUploadList
            items={uploads.items}
            onRemove={savedId ? undefined : uploads.remove}
            onRetry={savedId ? () => void retry() : undefined}
          />
          {preparing ? <p className="text-sm text-muted">{t('media.preparing')}</p> : null}
          {savedId || uploads.items.length >= MAX_PHOTOS_PER_UPLOAD ? null : (
            <AddPhotoButton
              disabled={busy}
              onPick={(files) => void uploads.pick(files, MAX_PHOTOS_PER_UPLOAD)}
            />
          )}
        </section>
      )}
      {savedId ? (
        <div className="flex flex-col gap-3">
          <p role="alert" className="text-sm font-semibold text-accent">
            {t('media.notStored')}
          </p>
          <button
            type="button"
            className="btn disabled:opacity-60"
            disabled={busy || uploads.busy}
            onClick={() => void retry()}
          >
            {t('media.retryAll')}
          </button>
          <button type="button" className="btn-soft" onClick={openSaved}>
            {t('moments.form.openMoment')}
          </button>
        </div>
      ) : (
        <FormButtons
          busy={busy || preparing}
          error={error && t(error)}
          saveLabel={moment ? t('moments.form.saveChanges') : t('moments.form.save')}
          cancelLabel={t('moments.form.cancel')}
          onCancel={back}
        />
      )}
    </form>
  );
}

/** `/moments/new` (with `?date=`) and `/moments/:id/edit`. */
export function MomentFormPage({ couple }: { couple: Couple }) {
  const { t } = useTranslation();
  const { id } = useParams();
  const [params] = useSearchParams();
  const state = useCoupleData();
  const title = id ? t('moments.form.editTitle') : t('moments.form.newTitle');
  if (state.status !== 'ready') {
    return (
      <Screen title={title}>
        <StatusView state={state} />
      </Screen>
    );
  }
  const moment = id ? state.data.moments.find((entry) => entry.id === id) : undefined;
  return (
    <Screen title={title}>
      {id && !moment ? (
        <GoneView message={t('moments.notFound')} />
      ) : (
        <MomentForm
          key={moment?.id ?? 'new'}
          couple={couple}
          moment={moment}
          defaultDate={initialEntryDate(params.get(DATE_PARAM))}
        />
      )}
    </Screen>
  );
}
