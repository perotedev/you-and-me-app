import { useTranslation } from 'react-i18next';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import type { MediaItem } from '@/media';
import { type Palette, useThemedStyles } from '@/theme';

import { usePhotoUrls } from './usePhotoUrls';

interface Props {
  photos: MediaItem[];
  onOpen: (photo: MediaItem) => void;
  testID: string;
}

/** A moment's photos as thumbnails; tapping one opens it. */
export function PhotoGrid({ photos, onOpen, testID }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const urls = usePhotoUrls(photos, 'thumb');
  return (
    <View style={styles.grid} testID={testID}>
      {photos.map((photo, index) => {
        const uri = urls.get(photo.id);
        return (
          <Pressable
            key={photo.id}
            accessibilityRole="button"
            accessibilityLabel={t('moments.detail.openPhoto')}
            onPress={() => onOpen(photo)}
            style={styles.cell}
            testID={`${testID}-${index}`}
          >
            {uri ? <Image source={{ uri }} style={styles.image} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    cell: {
      width: '31%',
      aspectRatio: 1,
      borderRadius: 8,
      overflow: 'hidden',
      backgroundColor: colors.tint,
    },
    image: { width: '100%', height: '100%' },
  });
