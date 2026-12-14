import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LOCALE_NAMES, MAX_PHOTOS_PER_UPLOAD } from 'shared';

import { Card } from '@/components/Card';
import { ConfirmDialog } from '@/components/ConfirmDialog';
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
import {
  backToMoments,
  deleteMoment,
  EDIT_MOMENT,
  fetchMoment,
  momentWhen,
  type Moment,
} from '@/moments';
import { PhotoGrid, PhotoGallery, PhotoUploadList } from '@/photos';
import { type Palette, useTheme, useThemedStyles } from '@/theme';

type LoadState =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'error' }
  | { status: 'ready'; moment: Moment };

export default function MomentScreen() {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const { t } = useTranslation();
  const { formattingLocale } = useLocale();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const uploads = usePhotoUploads();
  const photoSource = usePhotoSource('moment-photo-source');
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const closeGallery = useCallback(() => setOpenIndex(null), []);

  const reload = useCallback(async () => {
    const moment = await fetchMoment(id);
    setState((current) => {
      if (moment) return { status: 'ready', moment };
      if (moment === null) return { status: 'missing' };
      // Keep what is on screen after a network error.
      return current.status === 'ready' ? current : { status: 'error' };
    });
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  if (state.status === 'loading') {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <ActivityIndicator color={colors.primary} />
      </ScrollView>
    );
  }
  if (state.status !== 'ready') {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <ErrorText>
          {state.status === 'missing' ? t('moments.notFound') : t('moments.loadError')}
        </ErrorText>
        {state.status === 'error' ? (
          <Button title={t('moments.retry')} onPress={() => void reload()} variant="link" />
        ) : null}
        <Button title={t('moments.back')} onPress={() => backToMoments(router)} variant="link" />
      </ScrollView>
    );
  }

  const { moment } = state;
  const pending = uploads.items.filter((item) => item.status !== 'done');
  const room = MAX_PHOTOS_PER_UPLOAD - pending.length;

  async function addPhotos(source: PhotoSource) {
    await uploads.pick(room, source);
    await sendPhotos();
  }

  async function sendPhotos() {
    // Waits for device processing: upload() sends only prepared photos.
    if (await uploads.upload({ momentId: moment.id })) uploads.clear();
    await reload();
  }

  async function removePhoto(photo: MediaItem): Promise<string | null> {
    try {
      await supabaseStorage.remove([photo]);
    } catch (error) {
      if (error instanceof StorageError) return t('media.errors.generic');
      throw error;
    }
    // The gallery stays open on the next photo, and closes itself when none is left.
    await reload();
    return null;
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.topBar}>
        <IconButton
          icon="back"
          label={t('actions.back')}
          onPress={() => backToMoments(router)}
          testID="moment-back"
        />
        <View style={styles.topActions}>
          <IconButton
            icon="edit"
            label={t('actions.edit')}
            onPress={() => router.push({ pathname: EDIT_MOMENT, params: { id: moment.id } })}
            testID="moment-edit"
          />
          <IconButton
            icon="delete"
            label={t('actions.delete')}
            onPress={() => setConfirmingDelete(true)}
            testID="moment-delete"
          />
        </View>
      </View>
      <Card>
        <Text style={styles.title} accessibilityRole="header" testID="moment-title">
          {moment.title}
        </Text>
        <Text style={styles.muted} testID="moment-when">
          {momentWhen(moment, t, formattingLocale)}
        </Text>
        {moment.place ? (
          <Text style={styles.text} testID="moment-place">
            {moment.place}
          </Text>
        ) : null}
        {moment.description ? (
          <Text style={styles.text} lang={moment.language} testID="moment-description">
            {moment.description}
          </Text>
        ) : null}
        <Text style={styles.muted}>{LOCALE_NAMES[moment.language]}</Text>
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
              testID="moment-add-photos"
            />
          ) : null}
        </View>
        {moment.photos.length === 0 && pending.length === 0 ? (
          <Text style={styles.muted}>{t('moments.detail.noPhotos')}</Text>
        ) : null}
        <PhotoGrid photos={moment.photos} onOpen={setOpenIndex} testID="moment-grid" />
        <PhotoUploadList
          items={pending}
          onRetry={uploads.busy ? undefined : () => void sendPhotos()}
          testID="moment-uploads"
        />
      </Card>

      {photoSource.dialog}
      <PhotoGallery
        photos={moment.photos}
        initialIndex={openIndex}
        onClose={closeGallery}
        onDelete={removePhoto}
      />
      <ConfirmDialog
        visible={confirmingDelete}
        title={t('moments.detail.deleteTitle')}
        body={
          moment.photos.length > 0
            ? t('moments.detail.deleteBody', { count: moment.photos.length })
            : t('moments.detail.deletePhotoBody')
        }
        confirmTitle={t('moments.detail.confirmDelete')}
        cancelTitle={t('moments.detail.cancel')}
        onConfirm={async () => {
          if (!(await deleteMoment(moment))) return t('moments.errors.generic');
          setConfirmingDelete(false);
          backToMoments(router);
          return null;
        }}
        onClose={() => setConfirmingDelete(false)}
        testID="moment-delete-dialog"
      />
    </ScrollView>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    container: { padding: 16, gap: 16, maxWidth: 560, width: '100%', alignSelf: 'center' },
    topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    topActions: { flexDirection: 'row', gap: 4 },
    sectionRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    title: { fontSize: 26, fontWeight: '700', color: colors.text },
    text: { fontSize: 16, color: colors.text },
    muted: { fontSize: 14, color: colors.muted },
    section: { flex: 1, fontSize: 18, fontWeight: '700', color: colors.text },
  });
