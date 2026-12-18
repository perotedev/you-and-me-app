import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  groupPhotos,
  joinWithPrevious,
  localToday,
  momentSchema,
  photoDay,
  suggestDestinations,
  type MomentErrorKey,
  type MomentValues,
  type PhotoGroup,
  type PhotoTarget,
  type StoryEntry,
} from 'shared';

import { Skeleton } from '@/components/Skeleton';
import { Button, ErrorText, Field } from '@/components/form';
import { useLocale } from '@/i18n';
import { hasRoomFor, type UploadItem } from '@/media';
import { createMoment, momentWhen, type Moment } from '@/moments';
import { milestoneName, type Milestone } from '@/story';
import { type Palette, useThemedStyles } from '@/theme';

type Entry = StoryEntry<Milestone, Moment>;

/** How many thumbnails a group shows before the "+N" tile. */
const STRIP_SIZE = 6;
const TEST_ID = 'quick-add-split';

/** What the member chose for one group, kept by group id. */
interface GroupChoice {
  title: string;
  /** True to add the photos to the group's matching entry instead of a new moment. */
  useExisting: boolean;
  leftOut: boolean;
}

/** Once saving started: the moment created for a group (never created twice). */
type Created = Record<string, string>;

interface Props {
  coupleId: string;
  items: UploadItem[];
  moments: Moment[];
  milestones: Milestone[];
  busy: boolean;
  upload: (target: PhotoTarget, keys: readonly string[]) => Promise<boolean>;
  /** Back to the destination choice, with every photo still picked. */
  onBack: () => void;
  /** Every kept photo is stored. */
  onDone: () => void;
}

const emptyChoice: GroupChoice = { title: '', useExisting: false, leftOut: false };

/**
 * The picked photos split into suggested moments (one per day, or per place within a day),
 * reviewed by the member, then created and uploaded group by group. Grouping runs on the
 * device only; the place a photo was taken never leaves it.
 */
export function SuggestedMoments({
  coupleId,
  items,
  moments,
  milestones,
  busy,
  upload,
  onBack,
  onDone,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const { locale, formattingLocale } = useLocale();
  const [groups, setGroups] = useState<PhotoGroup[]>(() => groupPhotos(items));
  const [choices, setChoices] = useState<Record<string, GroupChoice>>({});
  const [titleErrors, setTitleErrors] = useState<Record<string, MomentErrorKey>>({});
  const [created, setCreated] = useState<Created>({});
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

  /** The best existing moment or milestone on the group's days, if any. */
  function matchOf(group: PhotoGroup): Entry | null {
    if (group.firstDay === null) return null;
    const days = group.keys.map((key) => photoDay(byKey.get(key)?.takenAt));
    return suggestDestinations(days, moments, milestones, 1)[0] ?? null;
  }

  const nameOf = (entry: Entry) =>
    entry.kind === 'moment' ? entry.moment.title : milestoneName(entry.milestone, t);
  const targetOf = (entry: Entry): PhotoTarget =>
    entry.kind === 'moment' ? { momentId: entry.moment.id } : { milestoneId: entry.milestone.id };

  const kept = groups.filter((group) => !choiceOf(group.id).leftOut);
  const keptKeys = kept.flatMap((group) => group.keys);
  const preparing = keptKeys.some((key) => byKey.get(key)?.status === 'preparing');

  function join(id: string) {
    setGroups((current) => joinWithPrevious(current, id));
    setChoices((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
    setTitleErrors((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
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
      language: locale,
    });
    if (parsed.success) return parsed.data;
    return (parsed.error.issues[0]?.message ?? 'moments.errors.generic') as MomentErrorKey;
  }

  async function save() {
    setError(null);
    // 1. Every new moment needs a valid title before anything is created.
    const values = new Map<string, MomentValues>();
    const errors: Record<string, MomentErrorKey> = {};
    for (const group of kept) {
      const match = matchOf(group);
      if (created[group.id] || (choiceOf(group.id).useExisting && match)) continue;
      const result = momentValues(group);
      if (typeof result === 'string') errors[group.id] = result;
      else values.set(group.id, result);
    }
    setTitleErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      // 2. Room for every photo not yet reserved, before creating anything.
      const bytes = keptKeys
        .map((key) => byKey.get(key))
        .filter((item) => item && item.status !== 'done' && !item.session && item.prepared)
        .reduce(
          (sum, item) => sum + item!.prepared!.info.byteSize + item!.prepared!.info.thumbByteSize,
          0,
        );
      if (bytes > 0 && (await hasRoomFor(coupleId, bytes)) === false) {
        setError(t('media.errors.quotaExceeded'));
        return;
      }

      // 3. Group by group, oldest first: create its moment once, then upload its photos.
      setStarted(true);
      const failed: string[] = [];
      const done: Created = { ...created };
      for (const group of kept) {
        const match = matchOf(group);
        let target: PhotoTarget;
        if (done[group.id]) {
          target = { momentId: done[group.id]! };
        } else if (choiceOf(group.id).useExisting && match) {
          target = targetOf(match);
        } else {
          const result = await createMoment(coupleId, values.get(group.id)!);
          if ('error' in result) {
            failed.push(group.id);
            continue;
          }
          done[group.id] = result.id;
          setCreated({ ...done });
          target = { momentId: result.id };
        }
        if (!(await upload(target, group.keys))) failed.push(group.id);
      }
      setFailedGroups(failed);
      if (failed.length === 0) onDone();
    } finally {
      setSaving(false);
    }
  }

  function strip(group: PhotoGroup) {
    const shown = group.keys.slice(0, STRIP_SIZE);
    const more = group.keys.length - shown.length;
    return (
      <View style={styles.strip}>
        {shown.map((key) => {
          const uri = byKey.get(key)?.previewUri;
          return (
            <View key={key} style={styles.thumb}>
              {uri ? <Image source={{ uri }} style={styles.image} /> : <Skeleton />}
            </View>
          );
        })}
        {more > 0 ? (
          <View style={[styles.thumb, styles.more]}>
            <Text style={styles.moreText}>{t('quickAdd.split.more', { count: more })}</Text>
          </View>
        ) : null}
      </View>
    );
  }

  function status(group: PhotoGroup): string | null {
    if (!started) return null;
    const groupItems = group.keys.map((key) => byKey.get(key)).filter(Boolean) as UploadItem[];
    const stored = groupItems.filter((item) => item.status === 'done').length;
    if (stored === groupItems.length) return t('quickAdd.split.stored');
    if (failedGroups.includes(group.id) && !saving) return t('quickAdd.split.failed');
    return t('quickAdd.split.uploading', { done: stored, total: groupItems.length });
  }

  return (
    <View style={styles.list} testID={TEST_ID}>
      <Text style={styles.intro}>{t('quickAdd.split.intro')}</Text>
      {groups.map((group, index) => {
        const choice = choiceOf(group.id);
        const match = matchOf(group);
        const when =
          group.firstDay === null
            ? t('quickAdd.split.noDate')
            : momentWhen(
                { happenedOn: group.firstDay, endedOn: group.lastDay },
                t,
                formattingLocale,
              );
        const toExisting = choice.useExisting && match !== null;
        const groupStatus = status(group);
        const editable = !started;
        return (
          <View
            key={group.id}
            style={[styles.group, choice.leftOut && styles.leftOut]}
            testID={`${TEST_ID}-group-${index}`}
          >
            <View style={styles.header}>
              <Text style={styles.when}>{when}</Text>
              <Text style={styles.muted}>
                {t('moments.photoCount', { count: group.keys.length })}
              </Text>
            </View>
            {strip(group)}
            {choice.leftOut ? (
              <Text style={styles.muted}>{t('quickAdd.split.leftOutHint')}</Text>
            ) : (
              <>
                {match ? (
                  <View style={styles.options} accessibilityRole="radiogroup">
                    <Chip
                      label={t('quickAdd.split.newMoment')}
                      selected={!toExisting}
                      disabled={!editable}
                      onPress={() => setChoice(group.id, { useExisting: false })}
                      testID={`${TEST_ID}-group-${index}-new`}
                    />
                    <Chip
                      label={t('quickAdd.addTo', { name: nameOf(match) })}
                      selected={toExisting}
                      disabled={!editable}
                      onPress={() => setChoice(group.id, { useExisting: true })}
                      testID={`${TEST_ID}-group-${index}-existing`}
                    />
                  </View>
                ) : null}
                {toExisting ? null : (
                  <Field
                    label={t('quickAdd.split.titleLabel')}
                    value={choice.title}
                    onChangeText={(title) => {
                      setChoice(group.id, { title });
                      setTitleErrors((current) => {
                        const next = { ...current };
                        delete next[group.id];
                        return next;
                      });
                    }}
                    editable={editable && !created[group.id]}
                    error={titleErrors[group.id] ? t(titleErrors[group.id]!) : undefined}
                    testID={`${TEST_ID}-group-${index}-title`}
                  />
                )}
              </>
            )}
            {groupStatus ? (
              <Text
                style={[styles.muted, failedGroups.includes(group.id) && !saving && styles.failed]}
                testID={`${TEST_ID}-group-${index}-status`}
              >
                {groupStatus}
              </Text>
            ) : null}
            {editable ? (
              <View style={styles.actions}>
                {index > 0 ? (
                  <Button
                    title={t('quickAdd.split.join')}
                    variant="link"
                    onPress={() => join(group.id)}
                    testID={`${TEST_ID}-group-${index}-join`}
                  />
                ) : null}
                <Button
                  title={
                    choice.leftOut ? t('quickAdd.split.include') : t('quickAdd.split.leaveOut')
                  }
                  variant="link"
                  onPress={() => setChoice(group.id, { leftOut: !choice.leftOut })}
                  testID={`${TEST_ID}-group-${index}-leave-out`}
                />
              </View>
            ) : null}
          </View>
        );
      })}
      {preparing ? <Text style={styles.muted}>{t('media.preparing')}</Text> : null}
      <ErrorText>{error}</ErrorText>
      <Button
        title={started ? t('media.retryAll') : t('quickAdd.split.save', { count: kept.length })}
        icon="save"
        onPress={() => void save()}
        loading={saving || busy}
        disabled={kept.length === 0 || preparing || saving || busy}
        testID={`${TEST_ID}-save`}
      />
      {started ? null : (
        <Button
          title={t('quickAdd.back')}
          onPress={onBack}
          variant="link"
          testID={`${TEST_ID}-back`}
        />
      )}
    </View>
  );
}

function Chip({
  label,
  selected,
  disabled,
  onPress,
  testID,
}: {
  label: string;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
  testID: string;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
      testID={testID}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    list: { gap: 12, alignSelf: 'stretch' },
    intro: { fontSize: 14, color: colors.muted },
    group: {
      gap: 10,
      padding: 12,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.tint,
      backgroundColor: colors.surface,
    },
    leftOut: { opacity: 0.6 },
    header: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
    when: { fontSize: 16, fontWeight: '600', color: colors.text, flexShrink: 1 },
    muted: { fontSize: 14, color: colors.muted },
    failed: { color: colors.error },
    strip: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    thumb: {
      width: 52,
      height: 52,
      borderRadius: 8,
      overflow: 'hidden',
      backgroundColor: colors.tint,
    },
    image: { width: '100%', height: '100%' },
    more: { alignItems: 'center', justifyContent: 'center' },
    moreText: { fontSize: 14, fontWeight: '600', color: colors.text },
    options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.tint,
      maxWidth: '100%',
    },
    chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
    chipText: { fontSize: 14, color: colors.text },
    chipTextSelected: { color: colors.white },
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  });
