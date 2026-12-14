import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { formatBytes, SUPABASE_STORAGE_QUOTA_BYTES } from 'shared';

import { FAB_CLEARANCE } from '@/components/Fab';
import { Button, ErrorText } from '@/components/form';
import { useLocale } from '@/i18n';
import { useAuth } from '@/auth';
import { useCoupleDrive, useStorageLabel, type MediaItem } from '@/media';
import { RemotePhoto } from '@/photos/RemotePhoto';
import { usePhotoUrls } from '@/photos/usePhotoUrls';
import { type Palette, useTheme, useThemedStyles } from '@/theme';

import { momentWhen } from './format';
import { MOMENT } from './navigation';
import { useMoments } from './useMoments';

/** The couple's moments with their covers, dates, photo counts and the storage summary. */
export function MomentsList() {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const { t } = useTranslation();
  const { formattingLocale } = useLocale();
  const router = useRouter();
  const { status, moments, usage, reload } = useMoments();
  const { couple } = useAuth();
  const { drive } = useCoupleDrive(couple?.id);
  const storageLabel = useStorageLabel(drive);

  // One request for every cover thumbnail on the list.
  const covers = moments.flatMap((moment) => moment.photos.slice(0, 1)) satisfies MediaItem[];
  const { urls: coverUrls, ready: coversReady } = usePhotoUrls(covers, 'thumb');

  let list: React.ReactNode;
  if (status === 'loading') {
    list = <ActivityIndicator color={colors.primary} />;
  } else if (status === 'error') {
    list = (
      <>
        <ErrorText>{t('moments.loadError')}</ErrorText>
        <Button title={t('moments.retry')} onPress={() => void reload()} variant="link" />
      </>
    );
  } else if (moments.length === 0) {
    list = (
      <Text style={styles.empty} testID="moments-empty">
        {t('moments.empty')}
      </Text>
    );
  } else {
    list = moments.map((moment) => {
      const cover = moment.photos[0];
      const coverUri = cover ? coverUrls.get(cover.id) : undefined;
      return (
        <Pressable
          key={moment.id}
          accessibilityRole="button"
          onPress={() => router.push({ pathname: MOMENT, params: { id: moment.id } })}
          style={styles.row}
          testID={`moment-${moment.id}`}
        >
          <View style={styles.cover}>
            {cover ? (
              <RemotePhoto
                uri={coverUri}
                cacheKey={`${cover.id}-thumb`}
                failed={coversReady && !coverUri}
                style={styles.coverImage}
                testID={`moment-${moment.id}-cover`}
              />
            ) : null}
          </View>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>{moment.title}</Text>
            <Text style={styles.muted}>{momentWhen(moment, t, formattingLocale)}</Text>
            {moment.photos.length > 0 ? (
              <Text style={styles.muted}>
                {t('moments.photoCount', { count: moment.photos.length })}
              </Text>
            ) : null}
          </View>
        </Pressable>
      );
    });
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {drive !== undefined ? (
        <Text style={styles.muted} testID="moments-storage">
          {storageLabel}
        </Text>
      ) : null}
      {usage !== null ? (
        <Text style={styles.muted} testID="moments-usage">
          {t('moments.usage', {
            used: formatBytes(usage, formattingLocale),
            quota: formatBytes(SUPABASE_STORAGE_QUOTA_BYTES, formattingLocale),
          })}
        </Text>
      ) : null}
      {list}
    </ScrollView>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    container: {
      padding: 16,
      paddingBottom: FAB_CLEARANCE,
      gap: 12,
      maxWidth: 720,
      width: '100%',
      alignSelf: 'center',
    },
    muted: { fontSize: 14, color: colors.muted },
    empty: { fontSize: 16, color: colors.muted, textAlign: 'center', paddingVertical: 24 },
    row: {
      flexDirection: 'row',
      gap: 12,
      padding: 12,
      borderRadius: 16,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.tint,
      alignItems: 'center',
    },
    cover: {
      width: 72,
      height: 72,
      borderRadius: 12,
      overflow: 'hidden',
      backgroundColor: colors.tint,
    },
    coverImage: { width: '100%', height: '100%' },
    rowText: { flex: 1, gap: 2 },
    rowTitle: { fontSize: 17, fontWeight: '600', color: colors.text },
  });
