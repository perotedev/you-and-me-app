import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text } from 'react-native';
import { initialEntryDate, MAX_PHOTOS_PER_UPLOAD, type MomentErrorKey } from 'shared';

import { useAuth } from '@/auth';
import { CenteredScreen } from '@/components/CenteredScreen';
import { usePhotoSource } from '@/components/PhotoSourceDialog';
import { Button, ErrorText } from '@/components/form';
import { useLocale } from '@/i18n';
import { usePhotoUploads } from '@/media';
import {
  backToMoments,
  createMoment,
  emptyMoment,
  MOMENT,
  MomentFields,
  useMomentForm,
} from '@/moments';
import { PhotoUploadList } from '@/photos';
import { type Palette, useThemedStyles } from '@/theme';

export default function NewMomentScreen() {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const router = useRouter();
  // Set when adding from a chapter on the Story tab: the chapter's start date.
  const { date } = useLocalSearchParams<{ date?: string }>();
  const { couple } = useAuth();
  const { locale } = useLocale();
  const uploads = usePhotoUploads();
  const photoSource = usePhotoSource('moment-photo-source');

  const [initial] = useState(() => emptyMoment(locale, initialEntryDate(date)));
  const form = useMomentForm(initial);
  const [error, setError] = useState<MomentErrorKey | null>(null);
  const [busy, setBusy] = useState(false);
  // Set once the moment is saved; then only the photos can still be retried.
  const [momentId, setMomentId] = useState<string | null>(null);

  const openMoment = (id: string) => router.replace({ pathname: MOMENT, params: { id } });

  async function submit() {
    if (!couple) return;
    if (momentId) {
      if (await uploads.upload({ momentId })) openMoment(momentId);
      return;
    }
    setError(null);
    const values = form.validate();
    if (!values) return;
    setBusy(true);
    const result = await createMoment(couple.id, values);
    if ('error' in result) {
      setBusy(false);
      setError(result.error);
      return;
    }
    setMomentId(result.id);
    const stored = await uploads.upload({ momentId: result.id });
    setBusy(false);
    if (stored) openMoment(result.id);
  }

  const saved = momentId !== null;
  const preparing = uploads.items.some((item) => item.status === 'preparing');
  const room = MAX_PHOTOS_PER_UPLOAD - uploads.items.length;

  return (
    <CenteredScreen title={t('moments.form.newTitle')} onClose={() => backToMoments(router)}>
      <MomentFields form={form} locked={saved} />

      <Text style={styles.section}>{t('moments.detail.photos')}</Text>
      <PhotoUploadList
        items={uploads.items}
        onRemove={saved ? undefined : uploads.remove}
        onRetry={saved && !uploads.busy ? () => void submit() : undefined}
        testID="moment-photos"
      />
      {!saved && room > 0 ? (
        <Button
          title={t('media.add')}
          icon="addPhoto"
          onPress={() => photoSource.open((source) => void uploads.pick(room, source))}
          variant="secondary"
          disabled={busy}
          testID="moment-add-photos"
        />
      ) : null}
      {photoSource.dialog}
      {preparing ? <Text style={styles.muted}>{t('media.preparing')}</Text> : null}

      <ErrorText>{error && t(error)}</ErrorText>
      {saved && !busy && !uploads.busy ? (
        <>
          <Text style={styles.muted} testID="moment-not-stored">
            {t('media.notStored')}
          </Text>
          <Button
            title={t('media.retryAll')}
            onPress={() => void submit()}
            testID="moment-retry-photos"
          />
          <Button
            title={t('moments.form.openMoment')}
            onPress={() => momentId && openMoment(momentId)}
            variant="link"
            testID="moment-open"
          />
        </>
      ) : (
        <>
          <Button
            title={t('moments.form.save')}
            icon="save"
            onPress={() => void submit()}
            loading={busy || uploads.busy}
            disabled={preparing}
            testID="moment-save"
          />
          <Button
            title={t('moments.form.cancel')}
            onPress={() => backToMoments(router)}
            variant="link"
            testID="moment-cancel"
          />
        </>
      )}
    </CenteredScreen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    section: { fontSize: 14, fontWeight: '600', color: colors.text },
    muted: { fontSize: 14, color: colors.muted },
  });
