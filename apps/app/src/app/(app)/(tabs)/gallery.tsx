import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Fab } from '@/components/Fab';
import { MomentsList } from '@/moments';
import {
  GalleryPhotos,
  QUICK_ADD,
  setGalleryView,
  useGalleryView,
  type GalleryView,
} from '@/photos';
import { type Palette, useThemedStyles } from '@/theme';

const VIEWS: readonly GalleryView[] = ['photos', 'moments'];

/** Every photo of the couple, or their moments, with "+" to add photos. */
export default function GalleryScreen() {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const router = useRouter();
  const view = useGalleryView();

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          {t('gallery.title')}
        </Text>
        <View style={styles.switch} accessibilityRole="tablist">
          {VIEWS.map((option) => {
            const selected = option === view;
            return (
              <Pressable
                key={option}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                onPress={() => setGalleryView(option)}
                style={[styles.option, selected && styles.optionSelected]}
                testID={`gallery-view-${option}`}
              >
                <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                  {t(option === 'photos' ? 'gallery.photos' : 'gallery.moments')}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <View style={styles.body}>{view === 'photos' ? <GalleryPhotos /> : <MomentsList />}</View>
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
      gap: 12,
      maxWidth: 720,
      width: '100%',
      alignSelf: 'center',
    },
    title: { fontSize: 28, fontWeight: '700', color: colors.text },
    switch: {
      flexDirection: 'row',
      padding: 4,
      borderRadius: 999,
      backgroundColor: colors.tint,
      alignSelf: 'flex-start',
    },
    option: { paddingVertical: 8, paddingHorizontal: 20, borderRadius: 999 },
    optionSelected: { backgroundColor: colors.surface },
    optionText: { fontSize: 15, color: colors.muted, fontWeight: '500' },
    optionTextSelected: { color: colors.primary, fontWeight: '700' },
    body: { flex: 1, minHeight: 0 },
  });
