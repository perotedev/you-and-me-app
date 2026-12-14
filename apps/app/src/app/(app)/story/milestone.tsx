import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator } from 'react-native';
import {
  availableMilestoneKinds,
  initialEntryDate,
  MILESTONE_NOTE_MAX_LENGTH,
  milestoneKindKey,
  milestoneSchema,
  STORY_TITLE_MAX_LENGTH,
  storyFormErrorKey,
  type MilestoneKind,
  type StoryErrorKey,
} from 'shared';

import { useAuth } from '@/auth';
import { CenteredScreen } from '@/components/CenteredScreen';
import { DateField } from '@/components/DateField';
import { Button, ErrorText, Field } from '@/components/form';
import {
  backToStory,
  deleteMilestone,
  DeleteConfirm,
  KindPicker,
  saveMilestone,
  useStory,
  type Milestone,
} from '@/story';
import { useTheme } from '@/theme';

export default function MilestoneScreen() {
  const colors = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  // `date` is set when adding from a chapter on the Story tab: the chapter's start date.
  const { id, date } = useLocalSearchParams<{ id?: string; date?: string }>();
  const { status, milestones } = useStory();

  const title = id ? t('story.milestoneForm.editTitle') : t('story.milestoneForm.newTitle');
  const milestone = id ? milestones.find((entry) => entry.id === id) : undefined;

  let body: React.ReactNode;
  if (status === 'loading') {
    body = <ActivityIndicator color={colors.primary} />;
  } else if (id && !milestone) {
    body = (
      <>
        <ErrorText>{t('story.errors.generic')}</ErrorText>
        <Button title={t('story.back')} onPress={() => backToStory(router)} variant="link" />
      </>
    );
  } else {
    const kinds = availableMilestoneKinds(
      milestones.map((entry) => entry.kind),
      milestone?.kind,
    );
    body = (
      <MilestoneForm
        key={milestone?.id ?? 'new'}
        milestone={milestone}
        kinds={kinds}
        initialDate={initialEntryDate(date)}
      />
    );
  }

  return (
    <CenteredScreen title={title} onClose={() => backToStory(router)}>
      {body}
    </CenteredScreen>
  );
}

type FieldErrors = {
  title?: StoryErrorKey;
  happenedOn?: StoryErrorKey;
  note?: StoryErrorKey;
};

function MilestoneForm({
  milestone,
  kinds,
  initialDate,
}: {
  milestone?: Milestone;
  kinds: MilestoneKind[];
  /** Date of a new milestone. */
  initialDate: string;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const { couple } = useAuth();
  // "custom" is always offered, so the list is never empty.
  const [kind, setKind] = useState<MilestoneKind>(milestone?.kind ?? kinds[0] ?? 'custom');
  const [name, setName] = useState(milestone?.title ?? '');
  const [happenedOn, setHappenedOn] = useState(milestone?.happenedOn ?? initialDate);
  const [note, setNote] = useState(milestone?.note ?? '');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<StoryErrorKey | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!couple) return;
    setError(null);
    const parsed = milestoneSchema.safeParse({ kind, title: name, happenedOn, note });
    if (!parsed.success) {
      const errors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if ((field === 'title' || field === 'happenedOn' || field === 'note') && !errors[field]) {
          errors[field] = storyFormErrorKey(issue.message);
        } else if (field === 'kind') {
          setError(storyFormErrorKey(issue.message));
        }
      }
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setBusy(true);
    const result = await saveMilestone(couple.id, parsed.data, milestone?.id);
    setBusy(false);
    if (result) setError(result);
    else backToStory(router);
  }

  const nameLabel =
    kind === 'custom' ? t('story.form.nameLabel') : t('story.form.nameOptionalLabel');
  const placeholder = kind === 'custom' ? undefined : t(milestoneKindKey(kind));

  return (
    <>
      <KindPicker
        label={t('story.milestoneForm.kindLabel')}
        kinds={kinds}
        value={kind}
        onChange={setKind}
        nameOf={(entry) => t(milestoneKindKey(entry))}
        testID="milestone-kind"
      />
      <Field
        label={nameLabel}
        placeholder={placeholder}
        value={name}
        onChangeText={setName}
        error={fieldErrors.title && t(fieldErrors.title)}
        maxLength={STORY_TITLE_MAX_LENGTH + 1}
        testID="milestone-name-input"
      />
      <DateField
        label={t('story.milestoneForm.dateLabel')}
        value={happenedOn}
        onChange={setHappenedOn}
        error={fieldErrors.happenedOn && t(fieldErrors.happenedOn)}
        testID="milestone-date-input"
      />
      <Field
        label={t('story.milestoneForm.noteLabel')}
        value={note}
        onChangeText={setNote}
        error={fieldErrors.note && t(fieldErrors.note)}
        maxLength={MILESTONE_NOTE_MAX_LENGTH + 1}
        multiline
        numberOfLines={3}
        testID="milestone-note-input"
      />
      <ErrorText>{error && t(error)}</ErrorText>
      <Button
        title={t('story.form.save')}
        icon="save"
        onPress={() => void submit()}
        loading={busy}
        testID="milestone-save"
      />
      <Button
        title={t('story.form.cancel')}
        onPress={() => backToStory(router)}
        variant="link"
        testID="milestone-cancel"
      />
      {milestone ? (
        <DeleteConfirm
          buttonTitle={t('story.milestoneForm.delete')}
          title={t('story.milestoneForm.deleteTitle')}
          body={t('story.milestoneForm.deleteBody')}
          onConfirm={async () => {
            const result = await deleteMilestone(milestone.id);
            if (!result) backToStory(router);
            return result;
          }}
          testID="milestone-delete"
        />
      ) : null}
    </>
  );
}
