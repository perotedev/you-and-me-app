import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import type { MediaItem } from '@/media';
import { type Palette, useThemedStyles } from '@/theme';

import { usePhotoUrls } from './usePhotoUrls';

const FADE = 'fade';
const CONTAIN = 'contain';

interface Props {
  photo: MediaItem | null;
  onClose: () => void;
  /** Deletes the photo; returns an error text, or null when it is gone. */
  onDelete: (photo: MediaItem) => Promise<string | null>;
}

/** A photo full size over a dark backdrop, with "Delete photo" (after confirming). */
export function PhotoViewer({ photo, onClose, onDelete }: Props) {
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const [confirming, setConfirming] = useState(false);
  const urls = usePhotoUrls(photo ? [photo] : [], 'full');
  const uri = photo ? urls.get(photo.id) : undefined;

  return (
    <Modal visible={photo !== null} animationType={FADE} onRequestClose={onClose}>
      <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <View style={styles.bar}>
          <Pressable accessibilityRole="button" onPress={onClose} testID="photo-close">
            <Text style={styles.action}>{t('moments.detail.close')}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => setConfirming(true)}
            testID="photo-delete"
          >
            <Text style={styles.action}>{t('moments.detail.deletePhoto')}</Text>
          </Pressable>
        </View>
        <View style={styles.body}>
          {uri ? (
            <Image source={{ uri }} style={styles.image} resizeMode={CONTAIN} testID="photo-full" />
          ) : (
            <ActivityIndicator color={styles.action.color} />
          )}
        </View>
      </View>
      <ConfirmDialog
        visible={confirming}
        title={t('moments.detail.deletePhotoTitle')}
        body={t('moments.detail.deletePhotoBody')}
        confirmTitle={t('moments.detail.confirmDelete')}
        cancelTitle={t('moments.detail.cancel')}
        onConfirm={async () => {
          if (!photo) return null;
          const error = await onDelete(photo);
          if (!error) setConfirming(false);
          return error;
        }}
        onClose={() => setConfirming(false)}
        testID="photo-delete-dialog"
      />
    </Modal>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.text },
    bar: { flexDirection: 'row', justifyContent: 'space-between', padding: 12 },
    action: { color: colors.white, fontSize: 16, padding: 8 },
    body: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    image: { width: '100%', height: '100%' },
  });
