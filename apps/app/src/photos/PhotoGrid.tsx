import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import type { MediaItem } from '@/media';
import { useThemedStyles } from '@/theme';

import { RemotePhoto } from './RemotePhoto';
import { usePhotoUrls } from './usePhotoUrls';

interface Props {
  photos: MediaItem[];
  /** Opens the photo at this position. */
  onOpen: (index: number) => void;
  testID: string;
}

/** A moment's photos as thumbnails; tapping one opens it. */
export function PhotoGrid({ photos, onOpen, testID }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const { urls, ready } = usePhotoUrls(photos, 'thumb');
  return (
    <View style={styles.grid} testID={testID}>
      {photos.map((photo, index) => {
        const uri = urls.get(photo.id);
        return (
          <Pressable
            key={photo.id}
            accessibilityRole="button"
            accessibilityLabel={t('moments.detail.openPhoto')}
            onPress={() => onOpen(index)}
            style={styles.cell}
            testID={`${testID}-${index}`}
          >
            <RemotePhoto
              uri={uri}
              cacheKey={`${photo.id}-thumb`}
              failed={ready && !uri}
              style={styles.image}
              testID={`${testID}-${index}-photo`}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    cell: {
      width: '31%',
      aspectRatio: 1,
      borderRadius: 8,
      overflow: 'hidden',
    },
    image: { width: '100%', height: '100%' },
  });
