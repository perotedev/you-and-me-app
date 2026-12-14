import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { chapterFor, formatDate, photoDay } from 'shared';

import { dateFromIso } from '@/components/dates';
import { FAB_CLEARANCE } from '@/components/Fab';
import { Button, ErrorText } from '@/components/form';
import { useLocale } from '@/i18n';
import { StorageError, supabaseStorage } from '@/media';
import { MOMENT, momentWhen } from '@/moments';
import { chapterName, MILESTONE, milestoneName, STORY, useStory, type Chapter } from '@/story';
import { type Palette, useTheme, useThemedStyles } from '@/theme';

import type { GalleryPhoto } from './gallery';
import { PhotoGallery } from './PhotoGallery';
import { RemotePhoto } from './RemotePhoto';
import { useGallery } from './useGallery';

const MAX_WIDTH = 720;
const PADDING = 16;
const GAP = 4;
const NARROW = 400;

type Row =
  | { type: 'month'; key: string; label: string }
  | { type: 'photos'; key: string; photos: { photo: GalleryPhoto; index: number }[] };

/** Month headings and rows of `columns` photos, in the gallery's order. */
function toRows(photos: GalleryPhoto[], columns: number, locale: string): Row[] {
  const rows: Row[] = [];
  let month = '';
  let row: { photo: GalleryPhoto; index: number }[] = [];
  photos.forEach((photo, index) => {
    // The month of the photo's moment or milestone, the date the gallery is ordered by.
    const date = dateFromIso(photo.sortOn);
    const key = photo.sortOn.slice(0, 7);
    if (key !== month) {
      if (row.length > 0)
        rows.push({ type: 'photos', key: `row-${row[0]?.photo.id}`, photos: row });
      row = [];
      month = key;
      rows.push({ type: 'month', key: `month-${key}`, label: formatDate(date, 'month', locale) });
    }
    row.push({ photo, index });
    if (row.length === columns) {
      rows.push({ type: 'photos', key: `row-${row[0]?.photo.id}`, photos: row });
      row = [];
    }
  });
  if (row.length > 0) rows.push({ type: 'photos', key: `row-${row[0]?.photo.id}`, photos: row });
  return rows;
}

/** Every photo of the couple, newest first, grouped by month. */
export function GalleryPhotos() {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const { t } = useTranslation();
  const { formattingLocale } = useLocale();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const gallery = useGallery();
  const { chapters } = useStory();
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const closeViewer = useCallback(() => setOpenIndex(null), []);
  const columns = width < NARROW ? 3 : 4;
  const cell = (Math.min(width, MAX_WIDTH) - PADDING * 2 - GAP * (columns - 1)) / columns;
  const rows = toRows(gallery.photos, columns, formattingLocale);

  async function removePhoto(photo: GalleryPhoto): Promise<string | null> {
    try {
      await supabaseStorage.remove([photo]);
    } catch (error) {
      if (error instanceof StorageError) return t('media.errors.generic');
      throw error;
    }
    gallery.drop(photo.id);
    return null;
  }

  function openEntry(photo: GalleryPhoto) {
    setOpenIndex(null);
    const { entry } = photo;
    router.push({
      pathname: entry.kind === 'moment' ? MOMENT : MILESTONE,
      params: { id: entry.id },
    });
  }

  function openStory() {
    setOpenIndex(null);
    router.navigate(STORY);
  }

  if (gallery.status === 'loading') {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (gallery.status === 'error') {
    return (
      <View style={styles.center}>
        <ErrorText>{t('gallery.loadError')}</ErrorText>
        <Button title={t('gallery.retry')} onPress={() => void gallery.reload()} variant="link" />
      </View>
    );
  }
  if (gallery.photos.length === 0) {
    return (
      <View style={styles.center}>
        <Text style={styles.empty} testID="gallery-empty">
          {t('gallery.empty')}
        </Text>
      </View>
    );
  }

  return (
    <>
      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        contentContainerStyle={styles.list}
        onEndReached={gallery.loadMore}
        onEndReachedThreshold={1}
        testID="gallery-photos"
        renderItem={({ item: row }) =>
          row.type === 'month' ? (
            <Text style={styles.month} accessibilityRole="header">
              {row.label}
            </Text>
          ) : (
            <View style={styles.row}>
              {row.photos.map(({ photo, index }) => {
                const uri = gallery.thumbs.get(photo.id);
                return (
                  <Pressable
                    key={photo.id}
                    accessibilityRole="button"
                    accessibilityLabel={t('moments.detail.openPhoto')}
                    onPress={() => setOpenIndex(index)}
                    style={[styles.cell, { width: cell, height: cell }]}
                    testID={`gallery-photo-${index}`}
                  >
                    <RemotePhoto
                      uri={uri}
                      cacheKey={`${photo.id}-thumb`}
                      failed={gallery.linked.has(photo.id) && !uri}
                      style={styles.image}
                    />
                  </Pressable>
                );
              })}
            </View>
          )
        }
      />
      <PhotoGallery
        photos={gallery.photos}
        initialIndex={openIndex}
        onClose={closeViewer}
        onDelete={removePhoto}
        thumbUrls={gallery.thumbs}
        info={(photo) => (
          <PhotoInfo
            photo={photo}
            chapters={chapters}
            onOpenEntry={() => openEntry(photo)}
            onOpenStory={openStory}
          />
        )}
      />
    </>
  );
}

interface InfoProps {
  photo: GalleryPhoto;
  chapters: Chapter[];
  onOpenEntry: () => void;
  onOpenStory: () => void;
}

/** Where a photo belongs: its moment or milestone, the chapter and the day it was taken. */
function PhotoInfo({ photo, chapters, onOpenEntry, onOpenStory }: InfoProps) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const { formattingLocale } = useLocale();
  const { entry } = photo;
  const name =
    entry.kind === 'moment'
      ? entry.title
      : milestoneName({ kind: entry.milestoneKind, title: entry.title }, t);
  const when =
    entry.kind === 'moment'
      ? momentWhen(entry, t, formattingLocale)
      : formatDate(dateFromIso(entry.happenedOn), 'long', formattingLocale);
  const chapter = chapterFor(chapters, entry.happenedOn);
  const taken = photoDay(photo.takenAt);
  return (
    <>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={t('gallery.openEntry', { name })}
        onPress={onOpenEntry}
        testID="photo-info-entry"
      >
        <Text style={styles.infoTitle}>{name}</Text>
        <Text style={styles.infoText}>{when}</Text>
      </Pressable>
      <Pressable accessibilityRole="link" onPress={onOpenStory} testID="photo-info-chapter">
        <Text style={[styles.infoText, styles.infoLink]}>
          {chapter ? t('story.inChapter', { name: chapterName(chapter, t) }) : t('story.before')}
        </Text>
      </Pressable>
      {taken ? (
        <Text style={styles.infoText} testID="photo-info-taken">
          {t('gallery.takenOn', {
            date: formatDate(dateFromIso(taken), 'long', formattingLocale),
          })}
        </Text>
      ) : null}
    </>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 },
    empty: { fontSize: 16, color: colors.muted, textAlign: 'center' },
    list: {
      padding: PADDING,
      paddingBottom: FAB_CLEARANCE,
      gap: GAP,
      maxWidth: MAX_WIDTH,
      width: '100%',
      alignSelf: 'center',
    },
    month: {
      fontSize: 16,
      fontWeight: '600',
      color: colors.text,
      marginTop: 12,
      marginBottom: 4,
      textTransform: 'capitalize',
    },
    row: { flexDirection: 'row', gap: GAP },
    cell: { borderRadius: 6, overflow: 'hidden', backgroundColor: colors.tint },
    image: { width: '100%', height: '100%' },
    infoTitle: { fontSize: 17, fontWeight: '600', color: colors.white },
    infoText: { fontSize: 14, color: colors.white },
    infoLink: { textDecorationLine: 'underline' },
  });
