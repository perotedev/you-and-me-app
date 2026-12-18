import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  availableMilestoneKinds,
  earliestPhotoDay,
  formatDate,
  groupPhotos,
  localToday,
  matchesName,
  photoDay,
  QUICK_ADD_MAX_PHOTOS,
  suggestDestinations,
  type MilestoneValues,
  type MomentErrorKey,
  type MomentValues,
  type PhotoTarget,
  type StoryEntry,
  type StoryErrorKey,
} from 'shared';

import { useAuth } from '@/auth';
import { CenteredScreen } from '@/components/CenteredScreen';
import { dateFromIso } from '@/components/dates';
import { ICONS } from '@/components/icons';
import { usePhotoSource } from '@/components/PhotoSourceDialog';
import { Button, ErrorText, Field } from '@/components/form';
import { useLocale } from '@/i18n';
import { usePhotoUploads } from '@/media';
import {
  createMoment,
  emptyMoment,
  MOMENT,
  MomentFields,
  momentWhen,
  useMomentForm,
  type Moment,
} from '@/moments';
import { PhotoUploadList } from '@/photos';
import { SuggestedMoments } from '@/quickAdd/SuggestedMoments';
import {
  createMilestone,
  MILESTONE,
  MilestoneFields,
  milestoneName,
  useMilestoneForm,
  STORY,
  useStory,
  type Milestone,
} from '@/story';
import { type Palette, useTheme, useThemedStyles } from '@/theme';

type Entry = StoryEntry<Milestone, Moment>;
type Step = 'picking' | 'choose' | 'other' | 'newMoment' | 'newMilestone' | 'split' | 'uploading';

/** Where the photos went, once the upload has started. */
interface Sending {
  target: PhotoTarget;
  /** Created in this flow: kept even when some photos are not stored. */
  created: boolean;
}

const HOME = '/';
const STEP = {
  choose: 'choose',
  other: 'other',
  newMoment: 'newMoment',
  newMilestone: 'newMilestone',
  split: 'split',
} as const satisfies Record<string, Step>;
const SUGGESTION_ID = 'quick-add-suggestion';
const ENTRY_ID = 'quick-add-entry';
const MOMENT_ERROR: MomentErrorKey = 'moments.errors.generic';
const STORY_ERROR: StoryErrorKey = 'story.errors.generic';

/**
 * Quick add: photos first (gallery, computer or camera), then where they go: a moment or
 * milestone on the same day, a new one, or any other. Nothing is stored before a
 * destination is chosen.
 */
export default function QuickAddScreen() {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const { t } = useTranslation();
  const { formattingLocale } = useLocale();
  const router = useRouter();
  const { couple } = useAuth();
  const { moments, milestones } = useStory();
  const uploads = usePhotoUploads();
  const photoSource = usePhotoSource('quick-add-source');
  const [step, setStep] = useState<Step>('picking');
  const [query, setQuery] = useState('');
  const [sending, setSending] = useState<Sending | null>(null);
  const started = useRef(false);

  function leave() {
    if (router.canGoBack()) router.back();
    else router.replace(HOME);
  }

  // Open the source once, when the screen opens.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    photoSource.open(
      (source) => {
        void uploads.pick(QUICK_ADD_MAX_PHOTOS, source).then((count) => {
          if (count === 0) leave();
          else setStep(STEP.choose);
        });
      },
      () => leave(),
    );
    // Runs once: the picker must not reopen on re-renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Removing every picked photo before sending ends the quick add.
  useEffect(() => {
    if (step !== 'picking' && step !== 'uploading' && uploads.items.length === 0) leave();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, uploads.items.length]);

  const days = uploads.items.map((item) => photoDay(item.prepared?.info.takenAt));
  const preparing = uploads.items.some((item) => item.status === 'preparing');
  const preparedCount = uploads.items.filter((item) => item.status !== 'preparing').length;
  // Grouping needs only the date and place read at pick time, so it shows while preparing.
  const groupCount = groupPhotos(uploads.items).length;
  const suggestions = suggestDestinations(days, moments, milestones);
  const everything = [
    ...moments.map<Entry>((moment) => ({ kind: 'moment', moment })),
    ...milestones.map<Entry>((milestone) => ({ kind: 'milestone', milestone })),
  ].sort((a, b) => {
    const left = a.kind === 'moment' ? a.moment : a.milestone;
    const right = b.kind === 'moment' ? b.moment : b.milestone;
    return (
      right.happenedOn.localeCompare(left.happenedOn) ||
      right.createdAt.localeCompare(left.createdAt)
    );
  });

  const nameOf = (entry: Entry) =>
    entry.kind === 'moment' ? entry.moment.title : milestoneName(entry.milestone, t);
  const whenOf = (entry: Entry) =>
    entry.kind === 'moment'
      ? momentWhen(entry.moment, t, formattingLocale)
      : formatDate(dateFromIso(entry.milestone.happenedOn), 'long', formattingLocale);

  function openTarget(target: PhotoTarget) {
    if ('momentId' in target) router.replace({ pathname: MOMENT, params: { id: target.momentId } });
    else router.replace({ pathname: MILESTONE, params: { id: target.milestoneId } });
  }

  async function send(target: PhotoTarget, created: boolean) {
    setSending({ target, created });
    setStep('uploading');
    if (await uploads.upload(target)) openTarget(target);
  }

  const toEntry = (entry: Entry) =>
    void send(
      entry.kind === 'moment' ? { momentId: entry.moment.id } : { milestoneId: entry.milestone.id },
      false,
    );

  function entryRow(entry: Entry, testPrefix: string) {
    const id = entry.kind === 'moment' ? entry.moment.id : entry.milestone.id;
    const name = nameOf(entry);
    const when = whenOf(entry);
    const kindLabel = entry.kind === 'moment' ? t('quickAdd.moment') : t('quickAdd.milestone');
    return (
      <Pressable
        key={`${entry.kind}-${id}`}
        accessibilityRole="button"
        accessibilityLabel={t('quickAdd.addTo', { name })}
        disabled={preparing}
        onPress={() => toEntry(entry)}
        style={({ pressed }) => [styles.entry, (pressed || preparing) && styles.dimmed]}
        testID={`${testPrefix}-${id}`}
      >
        <View style={styles.entryIcon}>
          <Ionicons
            name={entry.kind === 'moment' ? ICONS.calendar : ICONS.milestone}
            size={22}
            color={colors.primary}
          />
        </View>
        <View style={styles.entryText}>
          <Text style={styles.entryTitle}>{name}</Text>
          <Text style={styles.muted}>{`${kindLabel} · ${when}`}</Text>
        </View>
      </Pressable>
    );
  }

  const picked = (
    <PhotoUploadList
      items={uploads.items}
      onRemove={step === 'uploading' ? undefined : uploads.remove}
      onRetry={
        step === 'uploading' && sending && !uploads.busy
          ? () => void send(sending.target, sending.created)
          : undefined
      }
      testID="quick-add-photos"
    />
  );

  let body: React.ReactNode;
  if (step === 'picking') {
    body = <ActivityIndicator color={colors.primary} />;
  } else if (step === 'choose') {
    body = (
      <>
        {picked}
        {preparing ? (
          <Text style={styles.muted} testID="quick-add-preparing">
            {t('quickAdd.preparingCount', {
              done: preparedCount,
              total: uploads.items.length,
            })}
          </Text>
        ) : null}
        {groupCount > 1 ? (
          <Button
            title={t('quickAdd.split.action', { count: groupCount })}
            icon="split"
            onPress={() => setStep(STEP.split)}
            testID="quick-add-split-open"
          />
        ) : null}
        {suggestions.length > 0 ? (
          <View style={styles.group} testID="quick-add-suggestions">
            <Text style={styles.groupTitle}>{t('quickAdd.suggested')}</Text>
            {suggestions.map((entry) => entryRow(entry, SUGGESTION_ID))}
          </View>
        ) : null}
        <Button
          title={t('quickAdd.newMoment')}
          icon="create"
          onPress={() => setStep(STEP.newMoment)}
          variant={groupCount > 1 ? 'secondary' : 'primary'}
          disabled={preparing}
          testID="quick-add-new-moment"
        />
        <Button
          title={t('quickAdd.newMilestone')}
          icon="milestone"
          onPress={() => setStep(STEP.newMilestone)}
          variant="secondary"
          disabled={preparing}
          testID="quick-add-new-milestone"
        />
        <Button
          title={t('quickAdd.other')}
          onPress={() => setStep(STEP.other)}
          variant="secondary"
          disabled={preparing}
          testID="quick-add-other"
        />
      </>
    );
  } else if (step === 'split') {
    body = couple ? (
      <SuggestedMoments
        coupleId={couple.id}
        items={uploads.items}
        moments={moments}
        milestones={milestones}
        busy={uploads.busy}
        upload={uploads.upload}
        onBack={() => setStep(STEP.choose)}
        onDone={() => router.replace(STORY)}
      />
    ) : null;
  } else if (step === 'other') {
    const found = everything.filter((entry) => matchesName(query, nameOf(entry)));
    body = (
      <>
        {picked}
        <Field
          label={t('quickAdd.search')}
          value={query}
          onChangeText={setQuery}
          autoCapitalize="none"
          testID="quick-add-search"
        />
        <View style={styles.group}>
          {found.length > 0 ? (
            found.map((entry) => entryRow(entry, ENTRY_ID))
          ) : (
            <Text style={styles.muted}>{t('quickAdd.noResults')}</Text>
          )}
        </View>
        <Button
          title={t('quickAdd.back')}
          onPress={() => setStep(STEP.choose)}
          variant="link"
          testID="quick-add-back"
        />
      </>
    );
  } else if (step === 'newMoment' || step === 'newMilestone') {
    const initialDate = earliestPhotoDay(days) ?? localToday();
    body = (
      <>
        {picked}
        {step === 'newMoment' ? (
          <NewMomentStep
            initialDate={initialDate}
            onSave={async (values) => {
              if (!couple) return MOMENT_ERROR;
              const result = await createMoment(couple.id, values);
              if ('error' in result) return result.error;
              void send({ momentId: result.id }, true);
              return null;
            }}
          />
        ) : (
          <NewMilestoneStep
            initialDate={initialDate}
            milestones={milestones}
            onSave={async (values) => {
              if (!couple) return STORY_ERROR;
              const result = await createMilestone(couple.id, values);
              if ('error' in result) return result.error;
              void send({ milestoneId: result.id }, true);
              return null;
            }}
          />
        )}
        <Button
          title={t('quickAdd.back')}
          onPress={() => setStep(STEP.choose)}
          variant="link"
          testID="quick-add-back"
        />
      </>
    );
  } else {
    const failed = !uploads.busy && uploads.items.some((item) => item.status === 'failed');
    body = (
      <>
        {picked}
        {failed && sending?.created ? (
          <>
            <Text style={styles.muted} testID="quick-add-not-stored">
              {'momentId' in sending.target ? t('media.notStored') : t('media.notStoredMilestone')}
            </Text>
            <Button
              title={t('moments.form.openMoment')}
              onPress={() => openTarget(sending.target)}
              variant="link"
              testID="quick-add-open"
            />
          </>
        ) : null}
      </>
    );
  }

  return (
    <CenteredScreen title={t('quickAdd.title')} onClose={leave}>
      {body}
      {photoSource.dialog}
    </CenteredScreen>
  );
}

function NewMomentStep({
  initialDate,
  onSave,
}: {
  initialDate: string;
  /** Creates the moment and starts the upload; returns an error to show, or null. */
  onSave: (values: MomentValues) => Promise<MomentErrorKey | null>;
}) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const [initial] = useState(() => emptyMoment(locale, initialDate));
  const form = useMomentForm(initial);
  const [error, setError] = useState<MomentErrorKey | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setError(null);
    const values = form.validate();
    if (!values) return;
    setBusy(true);
    const result = await onSave(values);
    setBusy(false);
    setError(result);
  }

  return (
    <>
      <MomentFields form={form} />
      <ErrorText>{error && t(error)}</ErrorText>
      <Button
        title={t('moments.form.save')}
        icon="save"
        onPress={() => void save()}
        loading={busy}
        testID="quick-add-save"
      />
    </>
  );
}

function NewMilestoneStep({
  initialDate,
  milestones,
  onSave,
}: {
  initialDate: string;
  milestones: Milestone[];
  /** Creates the milestone and starts the upload; returns an error to show, or null. */
  onSave: (values: MilestoneValues) => Promise<StoryErrorKey | null>;
}) {
  const { t } = useTranslation();
  const [kinds] = useState(() => availableMilestoneKinds(milestones.map((entry) => entry.kind)));
  const form = useMilestoneForm(
    // "custom" is always offered, so the list is never empty.
    { kind: kinds[0] ?? 'custom', title: null, happenedOn: initialDate, note: null },
    kinds,
  );
  const [error, setError] = useState<StoryErrorKey | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setError(null);
    const values = form.validate();
    if (!values) return;
    setBusy(true);
    const result = await onSave(values);
    setBusy(false);
    setError(result);
  }

  const shown = error ?? form.formError;
  return (
    <>
      <MilestoneFields form={form} />
      <ErrorText>{shown && t(shown)}</ErrorText>
      <Button
        title={t('story.form.save')}
        icon="save"
        onPress={() => void save()}
        loading={busy}
        testID="quick-add-save"
      />
    </>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    group: { gap: 8, alignSelf: 'stretch' },
    groupTitle: { fontSize: 14, fontWeight: '600', color: colors.muted },
    muted: { fontSize: 14, color: colors.muted },
    entry: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 10,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.tint,
      backgroundColor: colors.surface,
    },
    dimmed: { opacity: 0.6 },
    entryIcon: {
      width: 44,
      height: 44,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.tint,
    },
    entryText: { flex: 1, gap: 2 },
    entryTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
  });
