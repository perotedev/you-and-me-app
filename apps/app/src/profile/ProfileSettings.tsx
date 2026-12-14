import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { displayNameSchema, DISPLAY_NAME_MAX_LENGTH, formErrorKey } from 'shared';

import { useAuth } from '@/auth/AuthProvider';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Dialog } from '@/components/Dialog';
import { Button, ErrorText, Field } from '@/components/form';
import { usePhotoSource } from '@/components/PhotoSourceDialog';
import { supabase } from '@/lib/supabase';
import type { PhotoSource } from '@/media';
import { type Palette, useThemedStyles } from '@/theme';

import { Avatar } from './Avatar';
import {
  pickProfilePhoto,
  prepareProfilePhoto,
  removeProfilePhoto,
  setProfilePhoto,
} from './photo';

const AVATAR_PX = 96;

/** Settings section: the person's photo and name, with edit name, change and remove photo. */
export function ProfileSettings() {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const { user, profile, refreshProfile, refreshCouple } = useAuth();
  const photoSource = usePhotoSource('profile-photo-source');
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [confirmingRemove, setConfirmingRemove] = useState(false);

  if (!user || !profile) return null;
  const userId = user.id;
  const hasPhoto = profile.avatar_path !== null || profile.avatar_url !== null;

  async function refresh() {
    // The partner's copy of this profile lives in the couple.
    await Promise.all([refreshProfile(), refreshCouple()]);
  }

  function openNameDialog() {
    setName(profile?.display_name ?? '');
    setNameError(null);
    setEditing(true);
  }

  async function saveName() {
    const parsed = displayNameSchema.safeParse({ displayName: name });
    if (!parsed.success) {
      setNameError(t(formErrorKey(parsed.error.issues[0]?.message)));
      return;
    }
    if (!supabase) return;
    setSavingName(true);
    setNameError(null);
    const { error } = await supabase
      .from('profiles')
      .update({ display_name: parsed.data.displayName })
      .eq('id', userId);
    if (error) {
      setSavingName(false);
      setNameError(t('profile.errors.nameFailed'));
      return;
    }
    await refresh();
    setSavingName(false);
    setEditing(false);
  }

  async function changePhoto(source: PhotoSource) {
    setPhotoFailed(false);
    try {
      const uri = await pickProfilePhoto(source);
      if (!uri) return;
      setPhotoBusy(true);
      const file = await prepareProfilePhoto(uri);
      await setProfilePhoto(userId, profile?.avatar_path ?? null, file);
      await refresh();
    } catch {
      setPhotoFailed(true);
    } finally {
      setPhotoBusy(false);
    }
  }

  async function removePhoto(): Promise<string | null> {
    try {
      await removeProfilePhoto(userId, profile?.avatar_path ?? null);
    } catch {
      return t('profile.errors.photoFailed');
    }
    await refresh();
    setConfirmingRemove(false);
    return null;
  }

  return (
    <View style={styles.section} testID="profile-settings">
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {t('profile.title')}
      </Text>
      <View style={styles.row}>
        <Avatar profile={profile} size={AVATAR_PX} testID="profile-avatar" />
        <Text style={styles.name} testID="profile-name">
          {profile.display_name}
        </Text>
      </View>
      <Button
        title={t('profile.editName')}
        icon="edit"
        onPress={openNameDialog}
        variant="secondary"
        testID="profile-edit-name"
      />
      <Button
        title={hasPhoto ? t('profile.changePhoto') : t('profile.addPhoto')}
        icon="camera"
        onPress={() => photoSource.open((source) => void changePhoto(source))}
        variant="secondary"
        loading={photoBusy}
        testID="profile-change-photo"
      />
      <ErrorText>{photoFailed ? t('profile.errors.photoFailed') : null}</ErrorText>
      {hasPhoto ? (
        <Button
          title={t('profile.removePhoto')}
          icon="delete"
          onPress={() => setConfirmingRemove(true)}
          variant="link"
          disabled={photoBusy}
          testID="profile-remove-photo"
        />
      ) : null}
      {photoSource.dialog}

      <Dialog
        visible={editing}
        title={t('profile.editNameTitle')}
        onClose={() => (savingName ? undefined : setEditing(false))}
        testID="profile-name-dialog"
      >
        <Field
          label={t('profile.nameLabel')}
          value={name}
          onChangeText={setName}
          error={nameError}
          maxLength={DISPLAY_NAME_MAX_LENGTH}
          autoFocus
          autoComplete="name"
          onSubmitEditing={() => void saveName()}
          testID="profile-name-input"
        />
        <Button
          title={t('profile.save')}
          onPress={() => void saveName()}
          loading={savingName}
          testID="profile-name-save"
        />
        <Button
          title={t('profile.cancel')}
          onPress={() => setEditing(false)}
          variant="link"
          disabled={savingName}
          testID="profile-name-cancel"
        />
      </Dialog>

      <ConfirmDialog
        visible={confirmingRemove}
        title={t('profile.removePhotoTitle')}
        body={t('profile.removePhotoBody')}
        confirmTitle={t('profile.confirmRemove')}
        cancelTitle={t('profile.cancel')}
        onConfirm={removePhoto}
        onClose={() => setConfirmingRemove(false)}
        testID="profile-remove-dialog"
      />
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    section: { gap: 12 },
    sectionTitle: {
      fontSize: 14,
      fontWeight: '600',
      textTransform: 'uppercase',
      color: colors.muted,
    },
    row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    name: { flex: 1, fontSize: 18, fontWeight: '600', color: colors.text },
  });
