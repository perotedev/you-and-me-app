import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator } from 'react-native';
import {
  availableMilestoneKinds,
  initialEntryDate,
  type MilestoneKind,
  type StoryErrorKey,
} from 'shared';

import { useAuth } from '@/auth';
import { CenteredScreen } from '@/components/CenteredScreen';
import { Button, ErrorText } from '@/components/form';
import {
  backToStory,
  closeToStory,
  deleteMilestone,
  DeleteConfirm,
  MilestoneFields,
  saveMilestone,
  useMilestoneForm,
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
  const form = useMilestoneForm(
    {
      // "custom" is always offered, so the list is never empty.
      kind: milestone?.kind ?? kinds[0] ?? 'custom',
      title: milestone?.title ?? null,
      happenedOn: milestone?.happenedOn ?? initialDate,
      note: milestone?.note ?? null,
    },
    kinds,
  );
  const [error, setError] = useState<StoryErrorKey | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!couple) return;
    setError(null);
    const values = form.validate();
    if (!values) return;
    setBusy(true);
    const result = await saveMilestone(couple.id, values, milestone?.id);
    setBusy(false);
    if (result) setError(result);
    else backToStory(router);
  }

  const shownError = error ?? form.formError;

  return (
    <>
      <MilestoneFields form={form} />
      <ErrorText>{shownError && t(shownError)}</ErrorText>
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
          body={
            milestone.photos.length > 0
              ? t('story.milestoneForm.deleteBody', { count: milestone.photos.length })
              : t('story.milestoneForm.deleteBody')
          }
          onConfirm={async () => {
            const result = await deleteMilestone(milestone);
            if (!result) closeToStory(router);
            return result;
          }}
          testID="milestone-delete"
        />
      ) : null}
    </>
  );
}
