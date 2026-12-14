import Ionicons from '@expo/vector-icons/Ionicons';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { IconButton } from '@/components/IconButton';
import { ICONS } from '@/components/icons';
import { sharePhoto, supabaseStorage, type MediaItem } from '@/media';
import { type Palette, useTheme, useThemedStyles } from '@/theme';

import { usePhotoUrls } from './usePhotoUrls';
import { ZoomablePhoto } from './ZoomablePhoto';

const FADE = 'fade';
const IS_WEB = Platform.OS === 'web';

interface Props<P extends MediaItem> {
  photos: P[];
  /** The photo to open at, or null when the gallery is closed. */
  initialIndex: number | null;
  onClose: () => void;
  /** Deletes the photo; returns an error text, or null when it is gone. */
  onDelete: (photo: P) => Promise<string | null>;
  /** Shown under the photo, for example where it belongs. */
  info?: (photo: P) => ReactNode;
  /** Thumbnail links already fetched by the caller, so the viewer does not ask again. */
  thumbUrls?: Map<string, string>;
}

/**
 * A moment's photos full screen: swipe (or buttons and arrow keys on web) between them,
 * zoom, share the photo file and delete the photo on screen.
 */
export function PhotoGallery<P extends MediaItem>({
  photos,
  initialIndex,
  onClose,
  onDelete,
  info,
  thumbUrls,
}: Props<P>) {
  const visible = initialIndex !== null && photos.length > 0;

  useEffect(() => {
    // The last photo was deleted: nothing left to show.
    if (initialIndex !== null && photos.length === 0) onClose();
  }, [initialIndex, photos.length, onClose]);

  return (
    <Modal visible={visible} animationType={FADE} onRequestClose={onClose}>
      {/* Android modals live outside the app's root view, so gestures need their own root. */}
      <GestureHandlerRootView style={rootStyle.flex}>
        {visible ? (
          <Gallery
            photos={photos}
            initialIndex={Math.min(initialIndex ?? 0, photos.length - 1)}
            onClose={onClose}
            onDelete={onDelete}
            info={info}
            thumbUrls={thumbUrls}
          />
        ) : null}
      </GestureHandlerRootView>
    </Modal>
  );
}

/**
 * Links to the full-size photos around the current one, kept while the gallery is open so
 * swiping back does not reload them. Photos whose link request failed are remembered.
 */
function useFullUrls(photos: MediaItem[], index: number) {
  const [urls, setUrls] = useState<Map<string, string>>(() => new Map());
  const [failed, setFailed] = useState<Set<string>>(() => new Set());
  // A photo of a disconnected Drive has no full-size link: the gallery shows its thumbnail.
  const wanted = photos
    .slice(Math.max(0, index - 1), index + 2)
    .filter((photo) => photo.available && !urls.has(photo.id) && !failed.has(photo.id));
  const key = wanted.map((photo) => photo.id).join(',');

  useEffect(() => {
    if (wanted.length === 0) return;
    let active = true;
    void supabaseStorage
      .viewUrls(wanted, 'full')
      .catch(() => new Map<string, string>())
      .then((got) => {
        if (!active) return;
        setUrls((current) => new Map([...current, ...got]));
        const missing = wanted.filter((photo) => !got.has(photo.id)).map((photo) => photo.id);
        if (missing.length > 0) setFailed((current) => new Set([...current, ...missing]));
      });
    return () => {
      active = false;
    };
    // `key` stands for `wanted`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { urls, failed };
}

interface GalleryProps<P extends MediaItem> extends Omit<Props<P>, 'initialIndex'> {
  initialIndex: number;
}

function Gallery<P extends MediaItem>({
  photos,
  initialIndex,
  onClose,
  onDelete,
  info,
  thumbUrls,
}: GalleryProps<P>) {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const list = useRef<FlatList<P>>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [index, setIndex] = useState(initialIndex);
  const [zoomed, setZoomed] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);

  // After a delete the list is shorter: stay on the photo that took the deleted one's place.
  const current = Math.min(index, photos.length - 1);
  const photo = photos[current];
  const fetchedThumbs = usePhotoUrls(thumbUrls ? [] : photos, 'thumb');
  const thumbs = thumbUrls ? { urls: thumbUrls } : fetchedThumbs;
  const full = useFullUrls(photos, current);

  const show = useCallback(
    (to: number) => {
      const next = Math.min(Math.max(to, 0), photos.length - 1);
      setIndex(next);
      setZoomed(false);
      setShareError(null);
      list.current?.scrollToIndex({ index: next, animated: true });
    },
    [photos.length],
  );

  useEffect(() => {
    // A delete made the list shorter: keep the pager on the photo now shown.
    list.current?.scrollToIndex({ index: current, animated: false });
    // Only when the number of photos changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photos.length]);

  useEffect(() => {
    if (!IS_WEB) return;
    function onKey(event: KeyboardEvent) {
      if (confirming) return;
      if (event.key === 'ArrowRight') show(current + 1);
      else if (event.key === 'ArrowLeft') show(current - 1);
      else if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirming, current, show, onClose]);

  function onLayout(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    if (width !== size?.width || height !== size?.height) setSize({ width, height });
  }

  function onScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    if (!size) return;
    const shown = Math.round(event.nativeEvent.contentOffset.x / size.width);
    if (shown !== current && shown >= 0 && shown < photos.length) {
      setIndex(shown);
      setZoomed(false);
      setShareError(null);
    }
  }

  async function share() {
    if (!photo) return;
    setSharing(true);
    setShareError(null);
    try {
      await sharePhoto(photo);
    } catch {
      setShareError(t('media.errors.shareFailed'));
    } finally {
      setSharing(false);
    }
  }

  return (
    <View
      style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      testID="photo-gallery"
    >
      <View style={styles.bar}>
        <IconButton
          icon="close"
          label={t('actions.close')}
          onPress={onClose}
          tone="onDark"
          testID="photo-close"
        />
        <Text style={styles.position} testID="photo-position">
          {t('moments.gallery.position', { current: current + 1, total: photos.length })}
        </Text>
        <View style={styles.actions}>
          {photo?.available ? (
            <IconButton
              icon="share"
              label={sharing ? t('moments.gallery.sharing') : t('actions.share')}
              onPress={() => void share()}
              disabled={sharing}
              tone="onDark"
              testID="photo-share"
            />
          ) : null}
          <IconButton
            icon="delete"
            label={t('moments.detail.deletePhoto')}
            onPress={() => setConfirming(true)}
            tone="onDark"
            testID="photo-delete"
          />
        </View>
      </View>
      {photo && !photo.available ? (
        <Text style={styles.error} testID="photo-unavailable">
          {t('moments.gallery.unavailable')}
        </Text>
      ) : null}
      {shareError ? (
        <Text style={styles.error} accessibilityRole="alert" testID="photo-share-error">
          {shareError}
        </Text>
      ) : null}

      <View style={styles.body} onLayout={onLayout}>
        {size ? (
          <FlatList
            ref={list}
            data={photos}
            keyExtractor={(item) => item.id}
            horizontal
            pagingEnabled
            scrollEnabled={!zoomed}
            showsHorizontalScrollIndicator={false}
            initialScrollIndex={current}
            getItemLayout={(_, at) => ({ length: size.width, offset: size.width * at, index: at })}
            onScroll={onScroll}
            scrollEventThrottle={16}
            windowSize={3}
            initialNumToRender={1}
            maxToRenderPerBatch={2}
            renderItem={({ item, index: at }) => (
              <ZoomablePhoto
                uri={item.available ? full.urls.get(item.id) : thumbs.urls.get(item.id)}
                placeholderUri={thumbs.urls.get(item.id)}
                cacheKey={item.available ? `${item.id}-full` : `${item.id}-thumb`}
                failed={full.failed.has(item.id)}
                photoWidth={item.width}
                photoHeight={item.height}
                boxWidth={size.width}
                boxHeight={size.height}
                active={at === current}
                panEnabled={zoomed && at === current}
                onZoomChange={setZoomed}
                testID={`photo-page-${at}`}
              />
            )}
          />
        ) : null}
        {IS_WEB ? (
          <>
            {current > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('moments.gallery.previous')}
                onPress={() => show(current - 1)}
                style={[styles.arrow, styles.arrowLeft]}
                testID="photo-previous"
              >
                <Ionicons name={ICONS.previous} size={32} color={colors.white} />
              </Pressable>
            ) : null}
            {current < photos.length - 1 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('moments.gallery.next')}
                onPress={() => show(current + 1)}
                style={[styles.arrow, styles.arrowRight]}
                testID="photo-next"
              >
                <Ionicons name={ICONS.next} size={32} color={colors.white} />
              </Pressable>
            ) : null}
          </>
        ) : null}
      </View>

      {photo && info ? <View style={styles.info}>{info(photo)}</View> : null}

      <ConfirmDialog
        visible={confirming}
        title={t('moments.detail.deletePhotoTitle')}
        body={t('moments.detail.deletePhotoBody')}
        confirmTitle={t('moments.detail.confirmDelete')}
        cancelTitle={t('moments.detail.cancel')}
        onConfirm={async () => {
          if (!photo) return null;
          const error = await onDelete(photo);
          if (!error) {
            setConfirming(false);
            setZoomed(false);
          }
          return error;
        }}
        onClose={() => setConfirming(false)}
        testID="photo-delete-dialog"
      />
    </View>
  );
}

const rootStyle = StyleSheet.create({ flex: { flex: 1 } });

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.text },
    bar: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 12,
      gap: 8,
    },
    actions: { flexDirection: 'row', gap: 4 },
    position: { color: colors.white, fontSize: 15 },
    error: { color: colors.white, fontSize: 15, textAlign: 'center', paddingHorizontal: 16 },
    body: { flex: 1 },
    info: { paddingHorizontal: 16, paddingVertical: 12, gap: 4 },
    arrow: {
      position: 'absolute',
      top: '50%',
      marginTop: -28,
      width: 56,
      height: 56,
      borderRadius: 28,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(0, 0, 0, 0.45)',
    },
    arrowLeft: { left: 12 },
    arrowRight: { right: 12 },
  });
