import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { chapterFor, formatDate, MAX_PHOTOS_PER_UPLOAD } from 'shared';

import { Card } from '@/components/Card';
import { dateFromIso } from '@/components/dates';
import { IconButton } from '@/components/IconButton';
import { usePhotoSource } from '@/components/PhotoSourceDialog';
import { Button, ErrorText } from '@/components/form';
import { useLocale } from '@/i18n';
import {
  StorageError,
  supabaseStorage,
  usePhotoUploads,
  type MediaItem,
  type PhotoSource,
} from '@/media';
import { PhotoGallery, PhotoGrid, PhotoUploadList } from '@/photos';
import { backToStory, chapterName, MILESTONE_FORM, milestoneName, useStory } from '@/story';
import { type Palette, useTheme, useThemedStyles } from '@/theme';

/** A milestone: its name, date, note, chapter and photos. */
export default function MilestoneScreen() {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const { t } = useTranslation();
  const { formattingLocale } = useLocale();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { status, milestones, chapters, reload } = useStory();
  const uploads = usePhotoUploads();
  const photoSource = usePhotoSource('milestone-photo-source');
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const closeGallery = useCallback(() => setOpenIndex(null), []);
  const milestone = milestones.find((entry) => entry.id === id);

  if (status === 'loading') {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <ActivityIndicator color={colors.primary} />
      </ScrollView>
    );
  }
  if (!milestone) {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <ErrorText>{t('story.errors.generic')}</ErrorText>
        <Button title={t('story.back')} onPress={() => backToStory(router)} variant="link" />
      </ScrollView>
    );
  }

  const name = milestoneName(milestone, t);
  const date = formatDate(dateFromIso(milestone.happenedOn), 'long', formattingLocale);
  const chapter = chapterFor(chapters, milestone.happenedOn);
  const pending = uploads.items.filter((item) => item.status !== 'done');
  const room = MAX_PHOTOS_PER_UPLOAD - pending.length;
  const milestoneId = milestone.id;

  async function sendPhotos() {
    // Waits for device processing: upload() sends only prepared photos.
    if (await uploads.upload({ milestoneId })) uploads.clear();
    await reload();
  }

  async function addPhotos(source: PhotoSource) {
    await uploads.pick(room, source);
    await sendPhotos();
  }

  async function removePhoto(photo: MediaItem): Promise<string | null> {
    try {
      await supabaseStorage.remove([photo]);
    } catch (error) {
      if (error instanceof StorageError) return t('media.errors.generic');
      throw error;
    }
    await reload();
    return null;
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.topBar}>
        <IconButton
          icon="back"
          label={t('actions.back')}
          onPress={() => backToStory(router)}
          testID="milestone-back"
        />
        <IconButton
          icon="edit"
          label={t('actions.edit')}
          onPress={() => router.push({ pathname: MILESTONE_FORM, params: { id: milestoneId } })}
          testID="milestone-edit"
        />
      </View>
      <Card>
        <Text style={styles.title} accessibilityRole="header" testID="milestone-title">
          {name}
        </Text>
        <Text style={styles.muted} testID="milestone-date">
          {date}
        </Text>
        <Text style={styles.muted} testID="milestone-chapter">
          {chapter ? t('story.inChapter', { name: chapterName(chapter, t) }) : t('story.before')}
        </Text>
        {milestone.note ? (
          <Text style={styles.text} testID="milestone-note">
            {milestone.note}
          </Text>
        ) : null}
      </Card>

      <Card>
        <View style={styles.sectionRow}>
          <Text style={styles.section} accessibilityRole="header">
            {t('moments.detail.photos')}
          </Text>
          {uploads.busy ? <ActivityIndicator color={colors.primary} /> : null}
          {room > 0 ? (
            <IconButton
              icon="addPhoto"
              label={t('actions.addPhoto')}
              onPress={() => photoSource.open((source) => void addPhotos(source))}
              disabled={uploads.busy}
              testID="milestone-add-photos"
            />
          ) : null}
        </View>
        {milestone.photos.length === 0 && pending.length === 0 ? (
          <Text style={styles.muted}>{t('story.noPhotos')}</Text>
        ) : null}
        <PhotoGrid photos={milestone.photos} onOpen={setOpenIndex} testID="milestone-grid" />
        <PhotoUploadList
          items={pending}
          onRetry={uploads.busy ? undefined : () => void sendPhotos()}
          testID="milestone-uploads"
        />
      </Card>

      {photoSource.dialog}
      <PhotoGallery
        photos={milestone.photos}
        initialIndex={openIndex}
        onClose={closeGallery}
        onDelete={removePhoto}
      />
    </ScrollView>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    container: { padding: 16, gap: 16, maxWidth: 560, width: '100%', alignSelf: 'center' },
    topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    sectionRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    title: { fontSize: 26, fontWeight: '700', color: colors.text },
    text: { fontSize: 16, color: colors.text },
    muted: { fontSize: 14, color: colors.muted },
    section: { flex: 1, fontSize: 18, fontWeight: '700', color: colors.text },
  });
