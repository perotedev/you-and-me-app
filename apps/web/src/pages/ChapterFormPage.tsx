import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import {
  CHAPTER_KINDS,
  chapterKindKey,
  chapterSchema,
  initialEntryDate,
  STORY_TITLE_MAX_LENGTH,
  storyFormErrorKey,
  type ChapterKind,
  type StoryErrorKey,
} from 'shared';

import type { Couple } from '@/auth/AuthProvider';
import { ConfirmDialog } from '@/components/form/ConfirmDialog';
import { DateField, KindChips, TextField } from '@/components/form/fields';
import { FormButtons } from '@/components/form/FormButtons';
import { DATE_PARAM, GoneView, Screen, STORY_PATH, useBack } from '@/components/Screen';
import { StatusView } from '@/components/StatusView';
import type { Chapter } from '@/data/story';
import { useCoupleData, useCoupleReload } from '@/data/useCoupleData';
import { deleteChapter, saveChapter } from '@/data/write';

const CUSTOM: ChapterKind = 'custom';

/** The next stage after the latest chapter that is not used yet, as in the app. */
function suggestedKind(chapters: Chapter[]): ChapterKind {
  const used = new Set(chapters.map((chapter) => chapter.kind));
  const latest = [...chapters].sort((a, b) => b.startedOn.localeCompare(a.startedOn))[0];
  const unused = CHAPTER_KINDS.filter((kind) => kind !== CUSTOM && !used.has(kind));
  const latestIndex = latest ? CHAPTER_KINDS.indexOf(latest.kind) : -1;
  return unused.find((kind) => CHAPTER_KINDS.indexOf(kind) > latestIndex) ?? unused[0] ?? CUSTOM;
}

type FieldErrors = Partial<Record<'title' | 'startedOn', StoryErrorKey>>;

function ChapterForm({
  couple,
  chapter,
  defaultKind,
  defaultDate,
}: {
  couple: Couple;
  chapter?: Chapter;
  defaultKind: ChapterKind;
  defaultDate: string;
}) {
  const { t } = useTranslation();
  const back = useBack();
  const navigate = useNavigate();
  const { reload } = useCoupleReload();
  const [kind, setKind] = useState<ChapterKind>(chapter?.kind ?? defaultKind);
  const [name, setName] = useState(chapter?.title ?? '');
  const [startedOn, setStartedOn] = useState(chapter?.startedOn ?? defaultDate);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<StoryErrorKey | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleteError, setDeleteError] = useState<StoryErrorKey | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    const parsed = chapterSchema.safeParse({ kind, title: name, startedOn });
    if (!parsed.success) {
      const errors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if ((field === 'title' || field === 'startedOn') && !errors[field]) {
          errors[field] = storyFormErrorKey(issue.message);
        } else if (field === 'kind') setError(storyFormErrorKey(issue.message));
      }
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setBusy(true);
    const result = await saveChapter(couple.id, parsed.data, chapter?.id);
    if (result) {
      setBusy(false);
      if (result === 'story.errors.dateTaken') setFieldErrors({ startedOn: result });
      else setError(result);
      return;
    }
    await reload();
    back();
  }

  async function remove() {
    if (!chapter) return;
    setBusy(true);
    setDeleteError(null);
    const result = await deleteChapter(chapter.id);
    if (result) {
      setBusy(false);
      setDeleteError(result);
      return;
    }
    await reload(() => void navigate(STORY_PATH, { replace: true }));
  }

  const options = CHAPTER_KINDS.map((value) => ({ value, label: t(chapterKindKey(value)) }));

  return (
    <form
      className="card flex flex-col gap-5 p-5"
      onSubmit={(event) => void submit(event)}
      noValidate
    >
      <KindChips
        label={t('story.chapterForm.kindLabel')}
        options={options}
        value={kind}
        onChange={setKind}
      />
      <TextField
        label={kind === CUSTOM ? t('story.form.nameLabel') : t('story.form.nameOptionalLabel')}
        placeholder={kind === CUSTOM ? undefined : t(chapterKindKey(kind))}
        value={name}
        onChange={setName}
        max={STORY_TITLE_MAX_LENGTH}
        error={fieldErrors.title && t(fieldErrors.title)}
      />
      <DateField
        label={t('story.chapterForm.startedOnLabel')}
        value={startedOn}
        onChange={setStartedOn}
        error={fieldErrors.startedOn && t(fieldErrors.startedOn)}
      />
      <FormButtons
        busy={busy}
        error={error && t(error)}
        saveLabel={t('story.form.save')}
        cancelLabel={t('story.form.cancel')}
        onCancel={back}
        deleteLabel={chapter ? t('story.chapterForm.delete') : undefined}
        onDelete={() => setConfirming(true)}
      />
      {confirming ? (
        <ConfirmDialog
          title={t('story.chapterForm.deleteTitle')}
          body={t('story.chapterForm.deleteBody')}
          confirmLabel={busy ? t('web.entry.deleting') : t('story.form.confirmDelete')}
          cancelLabel={t('story.form.cancel')}
          busy={busy}
          error={deleteError && t(deleteError)}
          onConfirm={() => void remove()}
          onCancel={() => {
            setConfirming(false);
            setDeleteError(null);
          }}
        />
      ) : null}
    </form>
  );
}

/** `/story/chapters/new` (with `?date=`) and `/story/chapters/:id`. */
export function ChapterFormPage({ couple }: { couple: Couple }) {
  const { t } = useTranslation();
  const { id } = useParams();
  const [params] = useSearchParams();
  const state = useCoupleData();
  const title = id ? t('story.chapterForm.editTitle') : t('story.chapterForm.newTitle');
  if (state.status !== 'ready') {
    return (
      <Screen title={title}>
        <StatusView state={state} />
      </Screen>
    );
  }
  const chapter = id ? state.data.chapters.find((entry) => entry.id === id) : undefined;
  return (
    <Screen title={title}>
      {id && !chapter ? (
        <GoneView message={t('story.errors.generic')} />
      ) : (
        <ChapterForm
          key={chapter?.id ?? 'new'}
          couple={couple}
          chapter={chapter}
          defaultKind={suggestedKind(state.data.chapters)}
          defaultDate={initialEntryDate(params.get(DATE_PARAM))}
        />
      )}
    </Screen>
  );
}
