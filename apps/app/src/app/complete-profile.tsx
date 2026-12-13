import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  DISPLAY_NAME_MAX_LENGTH,
  displayNameSchema,
  formErrorKey,
  type ProfileGender,
  type AuthErrorKey,
  type FormErrorKey,
} from 'shared';

import { useAuth } from '@/auth';
import { Button, Field } from '@/components/form';
import { supabase } from '@/lib/supabase';
import { GenderPicker } from '@/profile';
import { type Palette, useThemedStyles } from '@/theme';

export default function CompleteProfileScreen() {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const { user, refreshProfile } = useAuth();
  const [name, setName] = useState('');
  const [error, setError] = useState<FormErrorKey | AuthErrorKey | null>(null);
  const [busy, setBusy] = useState(false);
  const [gender, setGender] = useState<ProfileGender>(null);

  async function onSave() {
    const parsed = displayNameSchema.safeParse({ displayName: name });
    if (!parsed.success) {
      setError(formErrorKey(parsed.error.issues[0]?.message));
      return;
    }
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
    // With a name the guards move on to the home screen.
    await refreshProfile();
    setBusy(false);
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.flex}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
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
          <Text style={styles.genderLabel}>{t('appearance.optionalLabel')}</Text>
          <GenderPicker
            value={gender}
            onChange={setGender}
            label={t('appearance.optionalLabel')}
            disabled={busy}
            testID="name-gender"
          />
          <Button
            title={t('auth.completeProfile.save')}
            onPress={() => void onSave()}
            loading={busy}
            testID="save-name"
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    genderLabel: { alignSelf: 'stretch', fontSize: 14, fontWeight: '600', color: colors.text },
    container: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
    card: { width: '100%', maxWidth: 420, gap: 16, alignItems: 'center' },
    title: { fontSize: 28, fontWeight: '600', color: colors.text, textAlign: 'center' },
    body: { fontSize: 16, color: colors.muted, textAlign: 'center' },
  });
