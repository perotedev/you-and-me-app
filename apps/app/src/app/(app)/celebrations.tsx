import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Celebration } from 'shared';

import { CelebrationRow, coverOf, coversOf, useCelebrations } from '@/celebrations';
import { Card } from '@/components/Card';
import { dateFromIso } from '@/components/dates';
import { IconButton } from '@/components/IconButton';
import { ErrorText } from '@/components/form';
import { useLocale } from '@/i18n';
import { usePhotoUrls } from '@/photos';
import { useStory } from '@/story';
import { type Palette, useTheme, useThemedStyles } from '@/theme';

const HOME = '/';

/** Celebrations by month, as `[YYYY-MM, items]` in date order. */
function byMonth(items: Celebration[]): [string, Celebration[]][] {
  const months = new Map<string, Celebration[]>();
  for (const item of items) {
    const month = item.date.slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), item]);
  }
  return [...months.entries()];
}

/** Every celebration of the next twelve months, and today's on this day entries. */
export default function CelebrationsScreen() {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const { t } = useTranslation();
  const { formattingLocale } = useLocale();
  const router = useRouter();
  const story = useStory();
  const celebrations = useCelebrations(story);
  const { todays, upcoming } = celebrations;

  // Today's dates head the list; on this day entries are listed only for today.
  const onThisDay = useMemo(() => todays.filter((c) => c.type === 'onThisDay'), [todays]);
  const months = useMemo(
    () => byMonth([...todays.filter((c) => c.type !== 'onThisDay'), ...upcoming]),
    [todays, upcoming],
  );
  const covers = useMemo(
    () => coversOf([...todays, ...upcoming], celebrations),
    [todays, upcoming, celebrations],
  );
  const { urls, ready } = usePhotoUrls(covers, 'thumb');
  // "dezembro de 2026" becomes "Dezembro de 2026": only the first letter.
  const monthName = (month: string) => {
    const name = new Intl.DateTimeFormat(formattingLocale, {
      month: 'long',
      year: 'numeric',
    }).format(dateFromIso(`${month}-01`));
    return name.charAt(0).toLocaleUpperCase(formattingLocale) + name.slice(1);
  };

  function back() {
    if (router.canGoBack()) router.back();
    else router.replace(HOME);
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.topBar}>
        <IconButton
          icon="back"
          label={t('celebrations.back')}
          onPress={back}
          testID="celebrations-back"
        />
      </View>
      <Text style={styles.title} accessibilityRole="header">
        {t('celebrations.title')}
      </Text>

      {story.status === 'loading' ? <ActivityIndicator color={colors.primary} /> : null}
      {story.status === 'error' ? <ErrorText>{t('celebrations.loadError')}</ErrorText> : null}

      {onThisDay.length > 0 ? (
        <Card testID="celebrations-on-this-day">
          <Text style={styles.section} accessibilityRole="header">
            {t('celebrations.onThisDay')}
          </Text>
          {onThisDay.map((celebration) => (
            <CelebrationRow
              key={celebration.key}
              celebration={celebration}
              cover={coverOf(celebration, celebrations)}
              coverUrls={urls}
              coversReady={ready}
            />
          ))}
        </Card>
      ) : null}

      {story.status === 'ready' && months.length === 0 ? (
        <Text style={styles.muted}>{t('celebrations.empty')}</Text>
      ) : null}

      {months.map(([month, items]) => (
        <Card key={month} testID={`celebrations-month-${month}`}>
          <Text style={styles.section} accessibilityRole="header">
            {monthName(month)}
          </Text>
          {items.map((celebration) => (
            <CelebrationRow
              key={celebration.key}
              celebration={celebration}
              cover={coverOf(celebration, celebrations)}
              coverUrls={urls}
              coversReady={ready}
              showDate
            />
          ))}
        </Card>
      ))}
    </ScrollView>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    container: { gap: 16, padding: 16, maxWidth: 560, width: '100%', alignSelf: 'center' },
    topBar: { flexDirection: 'row', justifyContent: 'space-between' },
    title: { fontSize: 26, fontWeight: '700', color: colors.text },
    section: { fontSize: 17, fontWeight: '700', color: colors.text },
    muted: { fontSize: 15, color: colors.muted },
  });
