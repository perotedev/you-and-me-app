import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { parseGender, type ProfileGender } from 'shared';

import { useAuth } from '@/auth/AuthProvider';
import { ErrorText } from '@/components/form';
import { supabase } from '@/lib/supabase';
import { type Palette, useThemedStyles } from '@/theme';

import { GenderPicker } from './GenderPicker';

/** Settings section: the person's gender, saved right away; it sets the app colors. */
export function AppearanceSettings() {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const { user, profile, refreshProfile } = useAuth();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function onChange(gender: ProfileGender) {
    if (!supabase || !user) return;
    setBusy(true);
    setFailed(false);
    const { error } = await supabase.from('profiles').update({ gender }).eq('id', user.id);
    // The new palette applies as soon as the profile reloads.
    if (!error) await refreshProfile();
    setFailed(error !== null);
    setBusy(false);
  }

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {t('appearance.title')}
      </Text>
      <Text style={styles.hint}>{t('appearance.hint')}</Text>
      <GenderPicker
        value={parseGender(profile?.gender)}
        onChange={(gender) => void onChange(gender)}
        label={t('appearance.title')}
        disabled={busy}
        testID="gender"
      />
      <ErrorText>{failed ? t('auth.errors.generic') : null}</ErrorText>
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    section: { gap: 12, marginTop: 16 },
    sectionTitle: {
      fontSize: 14,
      fontWeight: '600',
      textTransform: 'uppercase',
      color: colors.muted,
    },
    hint: { fontSize: 14, color: colors.muted },
  });
