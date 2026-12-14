import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator } from 'react-native';
import {
  CHAPTER_KINDS,
  chapterKindKey,
  chapterSchema,
  localToday,
  STORY_TITLE_MAX_LENGTH,
  storyFormErrorKey,
  type ChapterKind,
  type StoryErrorKey,
} from 'shared';

import { useAuth } from '@/auth';
import { CenteredScreen } from '@/components/CenteredScreen';
import { DateField } from '@/components/DateField';
import { Button, ErrorText, Field } from '@/components/form';
import {
  backToStory,
  deleteChapter,
  DeleteConfirm,
  KindPicker,
  saveChapter,
  useStory,
  type Chapter,
} from '@/story';
import { useTheme } from '@/theme';

export default function ChapterScreen() {
  const colors = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { status, chapters } = useStory();

  const title = id ? t('story.chapterForm.editTitle') : t('story.chapterForm.newTitle');
  const chapter = id ? chapters.find((entry) => entry.id === id) : undefined;

  let body: React.ReactNode;
  if (status === 'loading') {
    body = <ActivityIndicator color={colors.primary} />;
  } else if (id && !chapter) {
    // Deleted meanwhile (for example by the partner), or the story could not load.
    body = (
      <>
        <ErrorText>{t('story.errors.generic')}</ErrorText>
        <Button title={t('story.back')} onPress={() => backToStory(router)} variant="link" />
      </>
    );
  } else {
    // Suggest the next unused stage after the latest chapter, else the first unused one.
    const usedKinds = new Set(chapters.map((entry) => entry.kind));
    const latest = chapters.reduce<(typeof chapters)[number] | undefined>(
      (last, entry) => (!last || entry.startedOn > last.startedOn ? entry : last),
      undefined,
    );
    const unused = CHAPTER_KINDS.filter((kind) => kind !== 'custom' && !usedKinds.has(kind));
    const latestIndex = latest ? CHAPTER_KINDS.indexOf(latest.kind) : -1;
    const suggested = unused.find((kind) => CHAPTER_KINDS.indexOf(kind) > latestIndex) ?? unused[0];
    body = (
      <ChapterForm key={chapter?.id ?? 'new'} chapter={chapter} defaultKind={suggested ?? CUSTOM} />
    );
  }

  return (
    <CenteredScreen title={title} onClose={() => backToStory(router)}>
      {body}
    </CenteredScreen>
  );
}

const CUSTOM: ChapterKind = 'custom';

type FieldErrors = { title?: StoryErrorKey; startedOn?: StoryErrorKey };

function ChapterForm({ chapter, defaultKind }: { chapter?: Chapter; defaultKind: ChapterKind }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { couple } = useAuth();
  const [kind, setKind] = useState<ChapterKind>(chapter?.kind ?? defaultKind);
  const [name, setName] = useState(chapter?.title ?? '');
  const [startedOn, setStartedOn] = useState(chapter?.startedOn ?? localToday());
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<StoryErrorKey | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!couple) return;
    setError(null);
    const parsed = chapterSchema.safeParse({ kind, title: name, startedOn });
    if (!parsed.success) {
      const errors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if ((field === 'title' || field === 'startedOn') && !errors[field]) {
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
    const result = await saveChapter(couple.id, parsed.data, chapter?.id);
    setBusy(false);
    if (result === 'story.errors.dateTaken') setFieldErrors({ startedOn: result });
    else if (result) setError(result);
    else backToStory(router);
  }

  const nameLabel =
    kind === 'custom' ? t('story.form.nameLabel') : t('story.form.nameOptionalLabel');
  const placeholder = kind === 'custom' ? undefined : t(chapterKindKey(kind));

  return (
    <>
      <KindPicker
        label={t('story.chapterForm.kindLabel')}
        kinds={CHAPTER_KINDS}
        value={kind}
        onChange={setKind}
        nameOf={(entry) => t(chapterKindKey(entry))}
        testID="chapter-kind"
      />
      <Field
        label={nameLabel}
        placeholder={placeholder}
        value={name}
        onChangeText={setName}
        error={fieldErrors.title && t(fieldErrors.title)}
        // One more than allowed, so an over-long paste shows the error instead of being cut.
        maxLength={STORY_TITLE_MAX_LENGTH + 1}
        testID="chapter-name-input"
      />
      <DateField
        label={t('story.chapterForm.startedOnLabel')}
        value={startedOn}
        onChange={setStartedOn}
        error={fieldErrors.startedOn && t(fieldErrors.startedOn)}
        testID="chapter-started-on-input"
      />
      <ErrorText>{error && t(error)}</ErrorText>
      <Button
        title={t('story.form.save')}
        icon="save"
        onPress={() => void submit()}
        loading={busy}
        testID="chapter-save"
      />
      <Button
        title={t('story.form.cancel')}
        onPress={() => backToStory(router)}
        variant="link"
        testID="chapter-cancel"
      />
      {chapter ? (
        <DeleteConfirm
          buttonTitle={t('story.chapterForm.delete')}
          title={t('story.chapterForm.deleteTitle')}
          body={t('story.chapterForm.deleteBody')}
          onConfirm={async () => {
            const result = await deleteChapter(chapter.id);
            if (!result) backToStory(router);
            return result;
          }}
          testID="chapter-delete"
        />
      ) : null}
    </>
  );
}
