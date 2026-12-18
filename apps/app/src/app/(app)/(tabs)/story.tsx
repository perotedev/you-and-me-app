import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  formatDate,
  matchingMilestoneKinds,
  MILESTONE_KINDS,
  milestoneKindKey,
  type StoryEntry,
} from 'shared';

import { useAuth } from '@/auth';

import { dateFromIso } from '@/components/dates';
import { Button, ErrorText } from '@/components/form';
import { FAB_CLEARANCE } from '@/components/Fab';
import { FabMenu } from '@/components/FabMenu';
import { IconButton } from '@/components/IconButton';
import { useLocale } from '@/i18n';
import { type MediaItem } from '@/media';
import { type Moment } from '@/moments/data';
import { NEW_MOMENT } from '@/moments';
import { usePhotoUrls } from '@/photos';
import {
  CHAPTER_FORM,
  chapterName,
  EntryRow,
  MILESTONE_FORM,
  NO_FILTERS,
  SearchBar,
  useStory,
  useStorySearch,
  type StoryFilters,
  type Milestone,
} from '@/story';
import { type Palette, useTheme, useThemedStyles } from '@/theme';

type Entry = StoryEntry<Milestone, Moment>;

const CHAPTER_ICON = 'chapter';
const MILESTONE_ICON = 'milestone';
const ADD_CHAPTER = 'add-chapter';
const ADD_MILESTONE = 'add-milestone';

export default function StoryScreen() {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const { t } = useTranslation();
  const { formattingLocale } = useLocale();
  const router = useRouter();
  const { couple } = useAuth();
  const { status, story, chapters: allChapters, moments, milestones } = useStory();
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<StoryFilters>(NO_FILTERS);

  // A chapter filter is its dates: from its start to its last day (open while current).
  const filterChapter = story.chapters.find(({ chapter }) => chapter.id === filters.chapterId);
  const search = useStorySearch(couple?.id ?? null, {
    query,
    milestoneKinds: matchingMilestoneKinds(query, MILESTONE_KINDS, (kind) =>
      t(milestoneKindKey(kind)),
    ),
    filters,
    chapterRange: filterChapter
      ? { from: filterChapter.chapter.startedOn, to: filterChapter.endsOn }
      : null,
  });
  const momentsById = new Map(moments.map((moment) => [moment.id, moment]));
  const milestonesById = new Map(milestones.map((milestone) => [milestone.id, milestone]));
  // Results whose entry is not loaded yet are skipped until the next focus reload.
  const results = search.hits.flatMap<Entry>((hit) => {
    if (hit.kind === 'moment') {
      const moment = momentsById.get(hit.id);
      return moment ? [{ kind: 'moment', moment }] : [];
    }
    const milestone = milestonesById.get(hit.id);
    return milestone ? [{ kind: 'milestone', milestone }] : [];
  });
  const clearSearch = () => {
    setQuery('');
    setFilters(NO_FILTERS);
  };

  // One request for every cover thumbnail on the timeline.
  const covers = [...moments, ...milestones].flatMap((entry) =>
    entry.photos.slice(0, 1),
  ) satisfies MediaItem[];
  const { urls: coverUrls, ready: coversReady } = usePhotoUrls(covers, 'thumb');

  const formatted = (iso: string) => formatDate(dateFromIso(iso), 'long', formattingLocale);

  const entryRow = (entry: Entry) => (
    <EntryRow
      key={`${entry.kind}-${entry.kind === 'moment' ? entry.moment.id : entry.milestone.id}`}
      entry={entry}
      coverUrls={coverUrls}
      coversReady={coversReady}
    />
  );

  const title = t('story.title');
  const loadError = status === 'error' ? t('story.errors.generic') : null;
  const hasChapters = story.chapters.length > 0;
  // Newest chapter first; the entries before the first chapter come last.
  const chapters = [...story.chapters].reverse();
  const hasBefore = story.beforeEntries.length > 0;
  const searching = search.status !== 'idle';

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>

        {status === 'ready' ? (
          <SearchBar
            query={query}
            onQuery={setQuery}
            filters={filters}
            onFilters={setFilters}
            chapters={allChapters}
          />
        ) : null}

        <ErrorText>{loadError}</ErrorText>
        {status === 'loading' ? <ActivityIndicator color={colors.primary} /> : null}

        {searching ? (
          <View style={styles.results} testID="story-results">
            {search.status === 'error' ? <ErrorText>{t('story.search.error')}</ErrorText> : null}
            {search.status === 'loading' && results.length === 0 ? (
              <ActivityIndicator color={colors.primary} />
            ) : null}
            {search.status === 'ready' && results.length === 0 ? (
              <>
                <Text style={styles.empty} testID="story-results-empty">
                  {t('story.search.none')}
                </Text>
                <Button
                  title={t('story.search.clear')}
                  variant="secondary"
                  onPress={clearSearch}
                  testID="story-results-clear"
                />
              </>
            ) : null}
            {results.length > 0 ? (
              <Text style={styles.muted} testID="story-results-count">
                {t('story.search.results', { count: results.length })}
              </Text>
            ) : null}
            {results.map(entryRow)}
            {search.more ? (
              <Text style={styles.muted} testID="story-results-more">
                {t('story.search.more', { count: results.length })}
              </Text>
            ) : null}
          </View>
        ) : null}

        {!searching && status === 'ready' && !hasChapters ? (
          <Text style={styles.empty} testID="story-empty">
            {t('story.empty')}
          </Text>
        ) : null}

        <View testID="story-timeline" style={searching ? styles.hidden : undefined}>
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
      <FabMenu
        label={t('story.add')}
        options={[
          {
            label: t('story.addMenu.chapter'),
            icon: CHAPTER_ICON,
            onPress: () => router.push(CHAPTER_FORM),
            testID: ADD_CHAPTER,
          },
          {
            label: t('story.addMenu.milestone'),
            icon: MILESTONE_ICON,
            onPress: () => router.push(MILESTONE_FORM),
            testID: ADD_MILESTONE,
          },
        ]}
        testID="fab-add-story"
      />
    </View>
  );
}

/** Width of the line column on the start side. */
const RAIL_PX = 24;
const MARKER_PX = 16;
/** Vertical center of a marker, aligned with the chapter name. */
const MARKER_TOP = 22;

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: { flex: 1 },
    container: {
      gap: 16,
      padding: 16,
      paddingBottom: FAB_CLEARANCE,
      maxWidth: 560,
      width: '100%',
      alignSelf: 'center',
    },
    title: { fontSize: 28, fontWeight: '700', color: colors.text },
    results: { gap: 8 },
    // Kept mounted (scroll position, cover requests) while a search shows instead.
    hidden: { display: 'none' },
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
  });
