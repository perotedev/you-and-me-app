import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  DISPLAY_NAME_MAX_LENGTH,
  displayNameSchema,
  formErrorKey,
  parseGender,
  type ProfileGender,
  type AuthErrorKey,
  type FormErrorKey,
} from 'shared';

import { useAuth } from '@/auth';
import { Card } from '@/components/Card';
import { Button, ErrorText, Field } from '@/components/form';
import { SettingsLink } from '@/components/SettingsLink';
import { supabase } from '@/lib/supabase';
import { GenderPicker } from '@/profile';
import { type Palette, useThemedStyles } from '@/theme';

export default function CompleteProfileScreen() {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const { user, profile, refreshProfile } = useAuth();
  // Google accounts (and people who only miss the gender) already have a name.
  const [name, setName] = useState(profile?.display_name ?? '');
  const [error, setError] = useState<FormErrorKey | AuthErrorKey | null>(null);
  const [busy, setBusy] = useState(false);
  const [gender, setGender] = useState<ProfileGender>(parseGender(profile?.gender));
  const [genderMissing, setGenderMissing] = useState(false);

  async function onSave() {
    const parsed = displayNameSchema.safeParse({ displayName: name });
    setError(parsed.success ? null : formErrorKey(parsed.error.issues[0]?.message));
    setGenderMissing(gender === null);
    if (!parsed.success || gender === null) return;
    if (!supabase || !user) return;
    setBusy(true);
    setError(null);
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ display_name: parsed.data.displayName, gender })
      .eq('id', user.id);
    if (updateError) {
      setBusy(false);
      setError('auth.errors.generic');
      return;
    }
    // With a name and a gender the guards move on to the home screen.
    await refreshProfile();
    setBusy(false);
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.flex}
    >
      <SettingsLink />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Card style={styles.card}>
          <Text style={styles.title}>{t('auth.completeProfile.title')}</Text>
          <Text style={styles.body}>{t('auth.completeProfile.subtitle')}</Text>
          <Field
            label={t('auth.completeProfile.nameLabel')}
            value={name}
            onChangeText={setName}
            onSubmitEditing={() => void onSave()}
            error={error && t(error)}
            // One more than allowed, so an over-long paste shows the error instead of
            // being cut silently.
            maxLength={DISPLAY_NAME_MAX_LENGTH + 1}
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            returnKeyType="done"
            testID="name-input"
          />
          <Text style={styles.genderLabel}>{t('appearance.stepLabel')}</Text>
          <GenderPicker
            value={gender}
            onChange={(value) => {
              setGender(value);
              setGenderMissing(false);
            }}
            label={t('appearance.stepLabel')}
            disabled={busy}
            testID="name-gender"
          />
          <View style={styles.genderError}>
            <ErrorText>{genderMissing ? t('appearance.required') : null}</ErrorText>
          </View>
          <Button
            title={t('auth.completeProfile.save')}
            icon="save"
            onPress={() => void onSave()}
            loading={busy}
            testID="save-name"
          />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    genderError: { alignSelf: 'stretch' },
    genderLabel: { alignSelf: 'stretch', fontSize: 14, fontWeight: '600', color: colors.text },
    container: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
    card: { width: '100%', maxWidth: 420, alignSelf: 'center', gap: 16, alignItems: 'center' },
    title: { fontSize: 28, fontWeight: '600', color: colors.text, textAlign: 'center' },
    body: { fontSize: 16, color: colors.muted, textAlign: 'center' },
  });
