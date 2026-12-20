import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import {
  availableMilestoneKinds,
  initialEntryDate,
  MILESTONE_NOTE_MAX_LENGTH,
  milestoneKindKey,
  milestoneSchema,
  STORY_TITLE_MAX_LENGTH,
  storyFormErrorKey,
  type MilestoneKind,
  type MilestoneValues,
  type StoryErrorKey,
} from 'shared';

import type { Couple } from '@/auth/AuthProvider';
import { ConfirmDialog } from '@/components/form/ConfirmDialog';
import { DateField, KindChips, TextArea, TextField } from '@/components/form/fields';
import { FormButtons } from '@/components/form/FormButtons';
import { DATE_PARAM, GoneView, Screen, STORY_PATH, useBack } from '@/components/Screen';
import { StatusView } from '@/components/StatusView';
import type { Milestone } from '@/data/story';
import { useCoupleData, useCoupleReload } from '@/data/useCoupleData';
import { deleteMilestone, saveMilestone } from '@/data/write';

const CUSTOM: MilestoneKind = 'custom';

type FieldErrors = Partial<Record<'title' | 'happenedOn' | 'note', StoryErrorKey>>;

/** The confirmation text: how many photos go with the milestone. */
export function milestoneDeleteBody(
  t: ReturnType<typeof useTranslation>['t'],
  photos: number,
): string {
  return photos > 0
    ? t('story.milestoneForm.deleteBody', { count: photos })
    : t('story.milestoneForm.deleteBody');
}

/** Deletes a milestone after the confirmation; shared by the form and the milestone screen. */
export function useDeleteMilestone(milestone: Milestone | undefined) {
  const { reload } = useCoupleReload();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<StoryErrorKey | null>(null);
  async function remove() {
    if (!milestone) return;
    setBusy(true);
    setError(null);
    const result = await deleteMilestone(milestone);
    if (result) {
      setBusy(false);
      setError(result);
      return;
    }
    await reload(() => void navigate(STORY_PATH, { replace: true }));
  }
  return { remove, busy, error, clearError: () => setError(null) };
}

export function MilestoneForm({
  couple,
  milestone,
  kinds,
  defaultDate,
  onCreate,
  onCancel,
}: {
  couple: Couple;
  milestone?: Milestone;
  kinds: MilestoneKind[];
  defaultDate: string;
  /** Saves a new milestone elsewhere (the quick add); returns an error to show, or null. */
  onCreate?: (values: MilestoneValues) => Promise<StoryErrorKey | null>;
  onCancel?: () => void;
}) {
  const { t } = useTranslation();
  const goBack = useBack();
  const back = onCancel ?? goBack;
  const { reload } = useCoupleReload();
  const [kind, setKind] = useState<MilestoneKind>(milestone?.kind ?? kinds[0] ?? CUSTOM);
  const [name, setName] = useState(milestone?.title ?? '');
  const [happenedOn, setHappenedOn] = useState(milestone?.happenedOn ?? defaultDate);
  const [note, setNote] = useState(milestone?.note ?? '');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<StoryErrorKey | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const deletion = useDeleteMilestone(milestone);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    const parsed = milestoneSchema.safeParse({ kind, title: name, happenedOn, note });
    if (!parsed.success) {
      const errors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if ((field === 'title' || field === 'happenedOn' || field === 'note') && !errors[field]) {
          errors[field] = storyFormErrorKey(issue.message);
        } else if (field === 'kind') setError(storyFormErrorKey(issue.message));
      }
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setBusy(true);
    if (onCreate && !milestone) {
      const refused = await onCreate(parsed.data);
      setBusy(false);
      setError(refused);
      return;
    }
    const result = await saveMilestone(couple.id, parsed.data, milestone?.id);
    if (result) {
      setBusy(false);
      setError(result);
      return;
    }
    await reload();
    back();
  }

  const options = kinds.map((value) => ({ value, label: t(milestoneKindKey(value)) }));

  return (
    <form
      className="card flex flex-col gap-5 p-5"
      onSubmit={(event) => void submit(event)}
      noValidate
    >
      <KindChips
        label={t('story.milestoneForm.kindLabel')}
        options={options}
        value={kind}
        onChange={setKind}
      />
      <TextField
        label={kind === CUSTOM ? t('story.form.nameLabel') : t('story.form.nameOptionalLabel')}
        placeholder={kind === CUSTOM ? undefined : t(milestoneKindKey(kind))}
        value={name}
        onChange={setName}
        max={STORY_TITLE_MAX_LENGTH}
        error={fieldErrors.title && t(fieldErrors.title)}
      />
      <DateField
        label={t('story.milestoneForm.dateLabel')}
        value={happenedOn}
        onChange={setHappenedOn}
        error={fieldErrors.happenedOn && t(fieldErrors.happenedOn)}
      />
      <TextArea
        label={t('story.milestoneForm.noteLabel')}
        value={note}
        onChange={setNote}
        max={MILESTONE_NOTE_MAX_LENGTH}
        error={fieldErrors.note && t(fieldErrors.note)}
      />
      <FormButtons
        busy={busy}
        error={error && t(error)}
        saveLabel={t('story.form.save')}
        cancelLabel={t('story.form.cancel')}
        onCancel={back}
        deleteLabel={milestone ? t('story.milestoneForm.delete') : undefined}
        onDelete={() => setConfirming(true)}
      />
      {confirming && milestone ? (
        <ConfirmDialog
          title={t('story.milestoneForm.deleteTitle')}
          body={milestoneDeleteBody(t, milestone.photos.length)}
          confirmLabel={deletion.busy ? t('web.entry.deleting') : t('story.form.confirmDelete')}
          cancelLabel={t('story.form.cancel')}
          busy={deletion.busy}
          error={deletion.error && t(deletion.error)}
          onConfirm={() => void deletion.remove()}
          onCancel={() => {
            setConfirming(false);
            deletion.clearError();
          }}
        />
      ) : null}
    </form>
  );
}

/** `/milestones/new` (with `?date=`) and `/milestones/:id/edit`. */
export function MilestoneFormPage({ couple }: { couple: Couple }) {
  const { t } = useTranslation();
  const { id } = useParams();
  const [params] = useSearchParams();
  const state = useCoupleData();
  const title = id ? t('story.milestoneForm.editTitle') : t('story.milestoneForm.newTitle');
  if (state.status !== 'ready') {
    return (
      <Screen title={title}>
        <StatusView state={state} />
      </Screen>
    );
  }
  const milestones = state.data.milestones;
  const milestone = id ? milestones.find((entry) => entry.id === id) : undefined;
  return (
    <Screen title={title}>
      {id && !milestone ? (
        <GoneView message={t('web.entry.milestoneNotFound')} />
      ) : (
        <MilestoneForm
          key={milestone?.id ?? 'new'}
          couple={couple}
          milestone={milestone}
          kinds={availableMilestoneKinds(
            milestones.map((entry) => entry.kind),
            milestone?.kind,
          )}
          defaultDate={initialEntryDate(params.get(DATE_PARAM))}
        />
      )}
    </Screen>
  );
}
