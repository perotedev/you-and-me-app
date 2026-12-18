import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { formatBytes, SUPABASE_STORAGE_QUOTA_BYTES } from 'shared';

import { useAuth } from '@/auth';
import { useLocale } from '@/i18n';
import { type Palette, useThemedStyles } from '@/theme';

import { useCoupleDrive } from './drive';
import { fetchUsage } from './usage';
import { useStorageLabel } from './useStorageLabel';

/** Where the couple's photos are kept and the space they use, reloaded on focus. */
export function StorageSummary() {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const { formattingLocale } = useLocale();
  const { couple } = useAuth();
  const coupleId = couple?.id ?? null;
  const { drive } = useCoupleDrive(coupleId ?? undefined);
  const label = useStorageLabel(drive);
  const [usage, setUsage] = useState<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!coupleId) return;
      let active = true;
      void fetchUsage(coupleId).then((bytes) => {
        // Keep the last value shown after a network error.
        if (active && bytes !== undefined) setUsage(bytes);
      });
      return () => {
        active = false;
      };
    }, [coupleId]),
  );

  return (
    <View style={styles.summary}>
      {drive !== undefined ? (
        <Text style={styles.muted} testID="storage-label">
          {label}
        </Text>
      ) : null}
      {usage !== null ? (
        <Text style={styles.muted} testID="storage-usage">
          {t('moments.usage', {
            used: formatBytes(usage, formattingLocale),
            quota: formatBytes(SUPABASE_STORAGE_QUOTA_BYTES, formattingLocale),
          })}
        </Text>
      ) : null}
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    summary: { gap: 2 },
    muted: { fontSize: 14, color: colors.muted },
  });
