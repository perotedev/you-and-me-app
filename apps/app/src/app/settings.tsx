import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LOCALE_NAMES, SUPPORTED_LOCALES, type LocaleChoice } from 'shared';

import { useAuth } from '@/auth';
import { Button } from '@/components/form';
import { CoupleSettings } from '@/couple';
import { useLocale } from '@/i18n';
import { supabase } from '@/lib/supabase';

const SIGN_IN = '/sign-in';

export default function SettingsScreen() {
  const { t } = useTranslation();
  const { choice, setLocale } = useLocale();
  const { user, couple } = useAuth();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function onSignOut() {
    if (!supabase) return;
    setSigningOut(true);
    // Ends only this device's session.
    await supabase.auth.signOut({ scope: 'local' });
    setSigningOut(false);
    router.replace(SIGN_IN);
  }

  const options: { value: LocaleChoice; label: string; lang?: string }[] = [
    { value: 'device', label: t('settings.language.useDevice') },
    // Language names stay in their own language, whatever the active language is.
    ...SUPPORTED_LOCALES.map((locale) => ({
      value: locale,
      label: LOCALE_NAMES[locale],
      lang: locale,
    })),
  ];

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Stack.Screen options={{ headerShown: true, title: t('settings.title') }} />
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {t('settings.language.title')}
      </Text>
      <View accessibilityRole="radiogroup" style={styles.group}>
        {options.map((option) => {
          const selected = option.value === choice;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLanguage={option.lang}
              onPress={() => setLocale(option.value)}
              style={[styles.option, selected && styles.optionSelected]}
              testID={`language-option-${option.value}`}
            >
              <View style={[styles.radio, selected && styles.radioSelected]} />
              <Text style={styles.optionLabel}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
      {couple ? <CoupleSettings couple={couple} /> : null}
      {user ? (
        <>
          <Text style={[styles.sectionTitle, styles.spaced]} accessibilityRole="header">
            {t('account.title')}
          </Text>
          <Text style={styles.optionLabel} testID="signed-in-as">
            {t('account.signedInAs', { email: user.email ?? '' })}
          </Text>
          <Button
            title={t('account.signOut')}
            onPress={() => void onSignOut()}
            loading={signingOut}
            variant="secondary"
            testID="sign-out"
          />
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'uppercase',
    color: '#555',
  },
  spaced: {
    marginTop: 16,
  },
  group: {
    gap: 8,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  optionSelected: {
    borderColor: '#1a5fb4',
    backgroundColor: '#eef4fc',
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#999',
  },
  radioSelected: {
    borderColor: '#1a5fb4',
    backgroundColor: '#1a5fb4',
  },
  optionLabel: {
    fontSize: 16,
  },
});
