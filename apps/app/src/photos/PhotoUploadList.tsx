import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import type { UploadItem } from '@/media';
import { type Palette, useTheme, useThemedStyles } from '@/theme';

interface Props {
  items: UploadItem[];
  /** Removing is offered only before a photo is sent. */
  onRemove?: (key: string) => void;
  onRetry?: () => void;
  testID: string;
}

/** Picked photos with their state: preparing, waiting, progress, sent or failed (with retry). */
export function PhotoUploadList({ items, onRemove, onRetry, testID }: Props) {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const { t } = useTranslation();
  if (items.length === 0) return null;

  return (
    <View style={styles.grid} testID={testID}>
      {items.map((item, index) => {
        let status: string | null = null;
        if (item.status === 'uploading') {
          status = t('media.uploading', { percent: Math.round(item.progress * 100) });
        } else if (item.status === 'done') {
          status = t('media.uploaded');
        } else if (item.status === 'failed') {
          status = item.error ? t(item.error) : t('media.failed');
        }
        return (
          <View key={item.key} style={styles.cell} testID={`${testID}-${index}`}>
            <View style={styles.preview}>
              {item.previewUri ? (
                <Image source={{ uri: item.previewUri }} style={styles.image} />
              ) : (
                <ActivityIndicator color={colors.primary} />
              )}
              {item.status === 'uploading' ? (
                <View style={[styles.bar, { width: `${Math.round(item.progress * 100)}%` }]} />
              ) : null}
            </View>
            {status ? (
              <Text
                style={[styles.status, item.status === 'failed' && styles.failed]}
                testID={`${testID}-${index}-status`}
                numberOfLines={3}
              >
                {status}
              </Text>
            ) : null}
            {item.status === 'failed' && onRetry && item.prepared ? (
              <Pressable
                accessibilityRole="button"
                onPress={onRetry}
                testID={`${testID}-${index}-retry`}
              >
                <Text style={styles.action}>{t('media.retry')}</Text>
              </Pressable>
            ) : null}
            {onRemove && (item.status === 'waiting' || item.status === 'failed') ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => onRemove(item.key)}
                testID={`${testID}-${index}-remove`}
              >
                <Text style={styles.action}>{t('media.remove')}</Text>
              </Pressable>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    cell: { width: '31%', gap: 4 },
    preview: {
      aspectRatio: 1,
      borderRadius: 8,
      overflow: 'hidden',
      backgroundColor: colors.tint,
      alignItems: 'center',
      justifyContent: 'center',
    },
    image: { width: '100%', height: '100%' },
    bar: { position: 'absolute', left: 0, bottom: 0, height: 4, backgroundColor: colors.primary },
    status: { fontSize: 12, color: colors.muted },
    failed: { color: colors.error },
    action: { fontSize: 14, color: colors.primary, paddingVertical: 2 },
  });
