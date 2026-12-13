import { Link, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { formatDate } from 'shared';

import { dateFromIso } from '@/components/dates';
import { Button, ErrorText } from '@/components/form';
import { useLocale } from '@/i18n';
import {
  CHAPTER_FORM,
  chapterName,
  MILESTONE_FORM,
  milestoneName,
  useStory,
  type Milestone,
} from '@/story';
import { type Palette, useTheme, useThemedStyles } from '@/theme';

export default function StoryScreen() {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const { t } = useTranslation();
  const { formattingLocale } = useLocale();
  const router = useRouter();
  const { status, story } = useStory();

  const formatted = (iso: string) => formatDate(dateFromIso(iso), 'long', formattingLocale);

  function milestoneRow(milestone: Milestone) {
    const name = milestoneName(milestone, t);
    const date = formatted(milestone.happenedOn);
    return (
      <Pressable
        key={milestone.id}
        accessibilityRole="button"
        onPress={() => router.push({ pathname: MILESTONE_FORM, params: { id: milestone.id } })}
        style={styles.milestone}
        testID={`milestone-${milestone.id}`}
      >
        <Text style={styles.milestoneName}>{name}</Text>
        <Text style={styles.muted}>{date}</Text>
        {milestone.note ? <Text style={styles.note}>{milestone.note}</Text> : null}
      </Pressable>
    );
  }

  const backLabel = t('story.back');
  const title = t('story.title');
  const loadError = status === 'error' ? t('story.errors.generic') : null;
  const hasChapters = story.chapters.length > 0;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Link href="/" style={styles.link}>
        {backLabel}
      </Link>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>

      <View style={styles.actions}>
        <Button
          title={t('story.addChapter')}
          onPress={() => router.push(CHAPTER_FORM)}
          testID="add-chapter"
        />
        <Button
          title={t('story.addMilestone')}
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

      {story.before.length > 0 ? (
        <View style={styles.group} testID="story-before">
          {hasChapters ? <Text style={styles.groupTitle}>{t('story.before')}</Text> : null}
          {story.before.map(milestoneRow)}
        </View>
      ) : null}

      {story.chapters.map(({ chapter, endsOn, isCurrent, milestones }) => {
        const name = chapterName(chapter, t);
        const period = endsOn
          ? t('story.range', { from: formatted(chapter.startedOn), to: formatted(endsOn) })
          : t('story.since', { date: formatted(chapter.startedOn) });
        const now = t('story.now');
        return (
          <View
            key={chapter.id}
            style={[styles.group, isCurrent && styles.current]}
            testID={`chapter-${chapter.id}`}
          >
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push({ pathname: CHAPTER_FORM, params: { id: chapter.id } })}
              style={styles.chapterHeader}
            >
              <View style={styles.chapterTitleRow}>
                <Text style={styles.chapterName}>{name}</Text>
                {isCurrent ? <Text style={styles.badge}>{now}</Text> : null}
              </View>
              <Text style={styles.muted}>{period}</Text>
            </Pressable>
            {milestones.map(milestoneRow)}
          </View>
        );
      })}
    </ScrollView>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    container: {
      gap: 16,
      padding: 24,
      maxWidth: 560,
      width: '100%',
      alignSelf: 'center',
    },
    link: { color: colors.primary, fontSize: 16, paddingVertical: 8 },
    title: { fontSize: 28, fontWeight: '600', color: colors.text },
    actions: { flexDirection: 'row', gap: 12 },
    empty: { fontSize: 16, color: colors.muted },
    group: {
      gap: 8,
      padding: 16,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    current: { borderColor: colors.primary, borderWidth: 2 },
    groupTitle: { fontSize: 14, fontWeight: '600', color: colors.muted },
    chapterHeader: { gap: 2 },
    chapterTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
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
    muted: { fontSize: 14, color: colors.muted },
    milestone: {
      gap: 2,
      paddingVertical: 8,
      paddingLeft: 12,
      borderLeftWidth: 3,
      borderLeftColor: colors.border,
    },
    milestoneName: { fontSize: 16, fontWeight: '600', color: colors.text },
    note: { fontSize: 15, color: colors.text },
  });
