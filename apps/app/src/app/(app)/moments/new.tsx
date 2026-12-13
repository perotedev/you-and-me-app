import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  LOCALE_NAMES,
  localToday,
  MAX_PHOTOS_PER_UPLOAD,
  MOMENT_DESCRIPTION_MAX_LENGTH,
  MOMENT_PLACE_MAX_LENGTH,
  MOMENT_TITLE_MAX_LENGTH,
  momentFormErrorKey,
  momentSchema,
  SUPPORTED_LOCALES,
  type AppLocale,
  type MomentErrorKey,
} from 'shared';

import { useAuth } from '@/auth';
import { CenteredScreen } from '@/components/CenteredScreen';
import { DateField } from '@/components/DateField';
import { Button, ErrorText, Field } from '@/components/form';
import { useLocale } from '@/i18n';
import { usePhotoUploads } from '@/media';
import { backToMoments, createMoment, MOMENT, PhotoUploadList } from '@/moments';
import { KindPicker } from '@/story';
import { type Palette, useThemedStyles } from '@/theme';

type FieldName = 'title' | 'happenedOn' | 'endedOn' | 'place' | 'description';
type FieldErrors = Partial<Record<FieldName, MomentErrorKey>>;
const FIELDS: readonly string[] = ['title', 'happenedOn', 'endedOn', 'place', 'description'];

export default function NewMomentScreen() {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const router = useRouter();
  const { couple } = useAuth();
  const { locale } = useLocale();
  const uploads = usePhotoUploads();

  const [title, setTitle] = useState('');
  const [happenedOn, setHappenedOn] = useState(localToday());
  const [isPeriod, setIsPeriod] = useState(false);
  const [endedOn, setEndedOn] = useState(localToday());
  const [place, setPlace] = useState('');
  const [description, setDescription] = useState('');
  const [language, setLanguage] = useState<AppLocale>(locale);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<MomentErrorKey | null>(null);
  const [busy, setBusy] = useState(false);
  // Set once the moment is saved; then only the photos can still be retried.
  const [momentId, setMomentId] = useState<string | null>(null);

  const openMoment = (id: string) => router.replace({ pathname: MOMENT, params: { id } });

  async function submit() {
    if (!couple) return;
    if (momentId) {
      if (await uploads.upload(momentId)) openMoment(momentId);
      return;
    }
    setError(null);
    const parsed = momentSchema.safeParse({
      title,
      happenedOn,
      endedOn: isPeriod ? endedOn : null,
      place,
      description,
      language,
    });
    if (!parsed.success) {
      const errors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0]);
        if (FIELDS.includes(field) && !errors[field as FieldName]) {
          errors[field as FieldName] = momentFormErrorKey(issue.message);
        }
      }
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setBusy(true);
    const result = await createMoment(couple.id, parsed.data);
    if ('error' in result) {
      setBusy(false);
      setError(result.error);
      return;
    }
    setMomentId(result.id);
    const stored = await uploads.upload(result.id);
    setBusy(false);
    if (stored) openMoment(result.id);
  }

  const saved = momentId !== null;
  const preparing = uploads.items.some((item) => item.status === 'preparing');
  const room = MAX_PHOTOS_PER_UPLOAD - uploads.items.length;

  return (
    <CenteredScreen title={t('moments.form.newTitle')}>
      <Field
        label={t('moments.form.titleLabel')}
        value={title}
        onChangeText={setTitle}
        error={fieldErrors.title && t(fieldErrors.title)}
        maxLength={MOMENT_TITLE_MAX_LENGTH + 1}
        editable={!saved}
        testID="moment-title-input"
      />
      <DateField
        label={isPeriod ? t('moments.form.startLabel') : t('moments.form.dateLabel')}
        value={happenedOn}
        onChange={setHappenedOn}
        error={fieldErrors.happenedOn && t(fieldErrors.happenedOn)}
        testID="moment-date-input"
      />
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: isPeriod, disabled: saved }}
        disabled={saved}
        onPress={() => setIsPeriod((value) => !value)}
        style={styles.toggle}
        testID="moment-period-toggle"
      >
        <View style={[styles.box, isPeriod && styles.boxChecked]} />
        <Text style={styles.toggleLabel}>{t('moments.form.periodToggle')}</Text>
      </Pressable>
      {isPeriod ? (
        <DateField
          label={t('moments.form.endLabel')}
          value={endedOn}
          onChange={setEndedOn}
          error={fieldErrors.endedOn && t(fieldErrors.endedOn)}
          testID="moment-end-input"
        />
      ) : null}
      <Field
        label={t('moments.form.placeLabel')}
        value={place}
        onChangeText={setPlace}
        error={fieldErrors.place && t(fieldErrors.place)}
        maxLength={MOMENT_PLACE_MAX_LENGTH + 1}
        editable={!saved}
        testID="moment-place-input"
      />
      <Field
        label={t('moments.form.descriptionLabel')}
        value={description}
        onChangeText={setDescription}
        error={fieldErrors.description && t(fieldErrors.description)}
        maxLength={MOMENT_DESCRIPTION_MAX_LENGTH + 1}
        multiline
        numberOfLines={4}
        editable={!saved}
        testID="moment-description-input"
      />
      <KindPicker
        label={t('moments.form.languageLabel')}
        kinds={SUPPORTED_LOCALES}
        value={language}
        onChange={(value) => {
          if (!saved) setLanguage(value);
        }}
        nameOf={(value) => LOCALE_NAMES[value]}
        testID="moment-language"
      />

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
          onPress={() => void uploads.pick(room)}
          variant="secondary"
          disabled={busy}
          testID="moment-add-photos"
        />
      ) : null}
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
    toggle: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
    box: { width: 20, height: 20, borderRadius: 4, borderWidth: 2, borderColor: colors.border },
    boxChecked: { borderColor: colors.primary, backgroundColor: colors.primary },
    toggleLabel: { fontSize: 16, color: colors.text },
    section: { fontSize: 14, fontWeight: '600', color: colors.text },
    muted: { fontSize: 14, color: colors.muted },
  });
