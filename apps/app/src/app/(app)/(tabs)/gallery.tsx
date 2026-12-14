import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { Fab } from '@/components/Fab';
import { StorageSummary } from '@/media';
import { GalleryPhotos, QUICK_ADD } from '@/photos';
import { type Palette, useThemedStyles } from '@/theme';

/** Every photo of the couple, newest first by their moment's or milestone's date. */
export default function GalleryScreen() {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          {t('gallery.title')}
        </Text>
        <StorageSummary />
      </View>
      <View style={styles.body}>
        <GalleryPhotos />
      </View>
      <Fab
        label={t('actions.addPhotos')}
        onPress={() => router.push(QUICK_ADD)}
        testID="gallery-add-photos"
      />
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: { flex: 1 },
    header: {
      paddingHorizontal: 16,
      paddingTop: 16,
      gap: 4,
      maxWidth: 720,
      width: '100%',
      alignSelf: 'center',
    },
    title: { fontSize: 28, fontWeight: '700', color: colors.text },
    body: { flex: 1, minHeight: 0 },
  });
