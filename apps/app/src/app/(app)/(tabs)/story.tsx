import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { formatDate, type StoryEntry } from 'shared';

import { dateFromIso } from '@/components/dates';
import { Button, ErrorText } from '@/components/form';
import { IconButton } from '@/components/IconButton';
import { ICONS } from '@/components/icons';
import { useLocale } from '@/i18n';
import { type MediaItem } from '@/media';
import { type Moment } from '@/moments/data';
import { MOMENT, momentWhen, NEW_MOMENT } from '@/moments';
import { RemotePhoto, usePhotoUrls } from '@/photos';
import {
  CHAPTER_FORM,
  chapterName,
  MILESTONE,
  MILESTONE_FORM,
  milestoneName,
  useStory,
  type Milestone,
} from '@/story';
import { type Palette, useTheme, useThemedStyles } from '@/theme';

type Entry = StoryEntry<Milestone, Moment>;

/** Size of an entry's cover or icon, in points. */
const THUMB_PX = 56;

export default function StoryScreen() {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const { t } = useTranslation();
  const { formattingLocale } = useLocale();
  const router = useRouter();
  const { status, story, moments, milestones } = useStory();

  // One request for every cover thumbnail on the timeline.
  const covers = [...moments, ...milestones].flatMap((entry) =>
    entry.photos.slice(0, 1),
  ) satisfies MediaItem[];
  const { urls: coverUrls, ready: coversReady } = usePhotoUrls(covers, 'thumb');

  const formatted = (iso: string) => formatDate(dateFromIso(iso), 'long', formattingLocale);

  function momentRow(moment: Moment) {
    const cover = moment.photos[0];
    const coverUri = cover ? coverUrls.get(cover.id) : undefined;
    const when = momentWhen(moment, t, formattingLocale);
    return (
      <Pressable
        key={`moment-${moment.id}`}
        accessibilityRole="link"
        accessibilityLabel={`${moment.title}, ${when}`}
        onPress={() => router.push({ pathname: MOMENT, params: { id: moment.id } })}
        style={styles.entry}
        testID={`story-moment-${moment.id}`}
      >
        <View style={styles.thumb}>
          {cover ? (
            <RemotePhoto
              uri={coverUri}
              cacheKey={`${cover.id}-thumb`}
              failed={coversReady && !coverUri}
              style={styles.thumbImage}
              testID={`story-moment-${moment.id}-cover`}
            />
          ) : (
            <Ionicons name={ICONS.calendar} size={24} color={colors.primary} />
          )}
        </View>
        <View style={styles.entryText}>
          <Text style={styles.entryTitle}>{moment.title}</Text>
          <Text style={styles.muted}>{when}</Text>
          {moment.photos.length > 0 ? (
            <Text style={styles.muted}>
              {t('moments.photoCount', { count: moment.photos.length })}
            </Text>
          ) : null}
        </View>
      </Pressable>
    );
  }

  function milestoneRow(milestone: Milestone) {
    const name = milestoneName(milestone, t);
    const date = formatted(milestone.happenedOn);
    const cover = milestone.photos[0];
    const coverUri = cover ? coverUrls.get(cover.id) : undefined;
    return (
      <Pressable
        key={`milestone-${milestone.id}`}
        accessibilityRole="link"
        accessibilityLabel={`${name}, ${date}`}
        onPress={() => router.push({ pathname: MILESTONE, params: { id: milestone.id } })}
        style={styles.entry}
        testID={`milestone-${milestone.id}`}
      >
        <View style={styles.thumb}>
          {cover ? (
            <RemotePhoto
              uri={coverUri}
              cacheKey={`${cover.id}-thumb`}
              failed={coversReady && !coverUri}
              style={styles.thumbImage}
              testID={`milestone-${milestone.id}-cover`}
            />
          ) : (
            <Ionicons name={ICONS.milestone} size={24} color={colors.primary} />
          )}
        </View>
        <View style={styles.entryText}>
          <Text style={styles.entryTitle}>{name}</Text>
          <Text style={styles.muted}>{date}</Text>
          {milestone.photos.length > 0 ? (
            <Text style={styles.muted}>
              {t('moments.photoCount', { count: milestone.photos.length })}
            </Text>
          ) : null}
          {milestone.note ? <Text style={styles.note}>{milestone.note}</Text> : null}
        </View>
      </Pressable>
    );
  }

  const entryRow = (entry: Entry) =>
    entry.kind === 'milestone' ? milestoneRow(entry.milestone) : momentRow(entry.moment);

  const title = t('story.title');
  const loadError = status === 'error' ? t('story.errors.generic') : null;
  const hasChapters = story.chapters.length > 0;
  // Newest chapter first; the entries before the first chapter come last.
  const chapters = [...story.chapters].reverse();
  const hasBefore = story.beforeEntries.length > 0;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>

      <View style={styles.actions}>
        <Button
          title={t('story.addChapter')}
          icon="chapter"
          onPress={() => router.push(CHAPTER_FORM)}
          testID="add-chapter"
        />
        <Button
          title={t('story.addMilestone')}
          icon="milestone"
          onPress={() => router.push(MILESTONE_FORM)}
          variant="secondary"
          testID="add-milestone"
        />
      </View>

      <ErrorText>{loadError}</ErrorText>
      {status === 'loading' ? <ActivityIndicator color={colors.primary} /> : null}

      {status === 'ready' && !hasChapters ? (
        <Text style={styles.empty} testID="story-empty">
          {t('story.empty')}
        </Text>
      ) : null}

      <View testID="story-timeline">
        {chapters.map(({ chapter, endsOn, isCurrent, entries }, index) => {
          const name = chapterName(chapter, t);
          const period = endsOn
            ? t('story.range', { from: formatted(chapter.startedOn), to: formatted(endsOn) })
            : t('story.since', { date: formatted(chapter.startedOn) });
          const now = t('story.now');
          const isLast = index === chapters.length - 1 && !hasBefore;
          return (
            <View key={chapter.id} style={styles.section} testID={`chapter-${chapter.id}`}>
              <View style={styles.rail}>
                {/* A lone section has nothing to connect to. */}
                {index === 0 && isLast ? null : (
                  <View
                    style={[
                      styles.line,
                      index === 0 && styles.lineFirst,
                      isLast && styles.lineLast,
                    ]}
                  />
                )}
                <View style={[styles.marker, isCurrent && styles.markerCurrent]} />
              </View>
              <View style={styles.sectionBody}>
                <View style={[styles.header, isCurrent && styles.headerCurrent]}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() =>
                      router.push({ pathname: CHAPTER_FORM, params: { id: chapter.id } })
                    }
                    style={styles.headerText}
                    testID={`chapter-${chapter.id}-open`}
                  >
                    <View style={styles.chapterTitleRow}>
                      <Text style={styles.chapterName}>{name}</Text>
                      {isCurrent ? <Text style={styles.badge}>{now}</Text> : null}
                    </View>
                    <Text style={styles.muted}>{period}</Text>
                  </Pressable>
                  <View style={styles.headerActions}>
                    <IconButton
                      icon="milestone"
                      label={t('story.addMilestoneHere')}
                      onPress={() =>
                        router.push({
                          pathname: MILESTONE_FORM,
                          params: { date: chapter.startedOn },
                        })
                      }
                      testID={`chapter-${chapter.id}-add-milestone`}
                    />
                    <IconButton
                      icon="addPhoto"
                      label={t('story.addMomentHere')}
                      onPress={() =>
                        router.push({ pathname: NEW_MOMENT, params: { date: chapter.startedOn } })
                      }
                      testID={`chapter-${chapter.id}-add-moment`}
                    />
                  </View>
                </View>
                {entries.length > 0 ? (
                  entries.map(entryRow)
                ) : (
                  <Text style={styles.emptyChapter} testID={`chapter-${chapter.id}-empty`}>
                    {t('story.emptyChapter')}
                  </Text>
                )}
              </View>
            </View>
          );
        })}

        {hasBefore ? (
          <View style={styles.section} testID="story-before">
            {hasChapters ? (
              <View style={styles.rail}>
                <View style={[styles.line, styles.lineLast]} />
                <View style={[styles.marker, styles.markerBefore]} />
              </View>
            ) : null}
            <View style={styles.sectionBody}>
              {hasChapters ? <Text style={styles.groupTitle}>{t('story.before')}</Text> : null}
              {story.beforeEntries.map(entryRow)}
            </View>
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}

/** Width of the line column on the start side. */
const RAIL_PX = 24;
const MARKER_PX = 16;
/** Vertical center of a marker, aligned with the chapter name. */
const MARKER_TOP = 22;

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    container: {
      gap: 16,
      padding: 16,
      paddingBottom: 32,
      maxWidth: 560,
      width: '100%',
      alignSelf: 'center',
    },
    title: { fontSize: 28, fontWeight: '700', color: colors.text },
    actions: { gap: 12 },
    empty: { fontSize: 16, color: colors.muted },
    section: { flexDirection: 'row', gap: 8 },
    rail: { width: RAIL_PX, alignItems: 'center' },
    line: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      width: 2,
      backgroundColor: colors.border,
    },
    lineFirst: { top: MARKER_TOP },
    lineLast: { bottom: undefined, height: MARKER_TOP },
    marker: {
      marginTop: MARKER_TOP - MARKER_PX / 2,
      width: MARKER_PX,
      height: MARKER_PX,
      borderRadius: MARKER_PX / 2,
      borderWidth: 2,
      borderColor: colors.primary,
      backgroundColor: colors.surface,
    },
    markerCurrent: { backgroundColor: colors.primary },
    markerBefore: { borderColor: colors.muted },
    sectionBody: { flex: 1, gap: 8, paddingBottom: 24 },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingVertical: 8,
      paddingLeft: 16,
      paddingRight: 4,
      borderRadius: 16,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.tint,
    },
    headerCurrent: { borderColor: colors.primary, borderWidth: 2 },
    headerText: { flex: 1, gap: 2, paddingVertical: 4 },
    headerActions: { flexDirection: 'row' },
    chapterTitleRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
    chapterName: { fontSize: 20, fontWeight: '600', color: colors.text },
    badge: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.white,
      backgroundColor: colors.primary,
      borderRadius: 8,
      paddingHorizontal: 8,
      paddingVertical: 2,
      overflow: 'hidden',
    },
    groupTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.muted,
      paddingTop: MARKER_TOP - 10,
    },
    muted: { fontSize: 14, color: colors.muted },
    emptyChapter: { fontSize: 14, color: colors.muted, paddingHorizontal: 4 },
    entry: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 10,
      borderRadius: 14,
      backgroundColor: colors.surface,
    },
    thumb: {
      width: THUMB_PX,
      height: THUMB_PX,
      borderRadius: 12,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.tint,
    },
    thumbImage: { width: '100%', height: '100%' },
    entryText: { flex: 1, gap: 2 },
    entryTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
    note: { fontSize: 15, color: colors.text },
  });
