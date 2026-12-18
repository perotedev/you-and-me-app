import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { Button } from '@/components/form';
import { usePhotoUrls } from '@/photos';
import { type Palette, useThemedStyles } from '@/theme';

import { CelebrationRow } from './CelebrationRow';
import { coverOf, coversOf } from './covers';
import { CELEBRATIONS } from './navigation';
import { type Celebrations, UPCOMING_COUNT } from './useCelebrations';

/**
 * The Home "Today" card: today's celebrations (or a quiet message), the next dates, and a
 * link to the Celebrations screen. Hidden until the entries load and when the space is empty.
 */
export function TodayCard({ celebrations }: { celebrations: Celebrations }) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const router = useRouter();
  const { todays, upcoming } = celebrations;
  const next = useMemo(() => upcoming.slice(0, UPCOMING_COUNT), [upcoming]);
  const covers = useMemo(
    () => coversOf([...todays, ...next], celebrations),
    [todays, next, celebrations],
  );
  const { urls, ready } = usePhotoUrls(covers, 'thumb');

  if (!celebrations.ready || !celebrations.hasEntries) return null;

  return (
    <Card testID="today-card">
      <Text style={styles.title} accessibilityRole="header">
        {t('celebrations.today')}
      </Text>
      {todays.length === 0 ? (
        <Text style={styles.muted} testID="today-nothing">
          {t('celebrations.nothingToday')}
        </Text>
      ) : (
        todays.map((celebration) => (
          <CelebrationRow
            key={celebration.key}
            celebration={celebration}
            cover={coverOf(celebration, celebrations)}
            coverUrls={urls}
            coversReady={ready}
          />
        ))
      )}
      {next.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.subtitle} accessibilityRole="header">
            {t('celebrations.upcoming')}
          </Text>
          {next.map((celebration) => (
            <CelebrationRow
              key={celebration.key}
              celebration={celebration}
              cover={coverOf(celebration, celebrations)}
              coverUrls={urls}
              coversReady={ready}
              showDate
            />
          ))}
        </View>
      ) : null}
      <Button
        title={t('celebrations.seeAll')}
        onPress={() => router.push(CELEBRATIONS)}
        variant="link"
        testID="see-all-celebrations"
      />
    </Card>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    title: { fontSize: 18, fontWeight: '700', color: colors.text },
    subtitle: { fontSize: 15, fontWeight: '700', color: colors.muted },
    section: { gap: 12, marginTop: 4 },
    muted: { fontSize: 15, color: colors.muted },
  });
