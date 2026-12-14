import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LOCALE_NAMES, SUPPORTED_LOCALES, type LocaleChoice } from 'shared';

import { DeleteAccountDialog, SignOutControl, useAuth } from '@/auth';
import { canInvite, CoupleSettings, InvitePanel, partnerOf } from '@/couple';
import { Button } from '@/components/form';
import { useLocale } from '@/i18n';
import { StorageSettings } from '@/media';
import { AppearanceSettings, ProfileSettings } from '@/profile';
import { type Palette, useThemedStyles } from '@/theme';

const HOME = '/';

export default function SettingsScreen() {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const { choice, setLocale } = useLocale();
  const { user, couple } = useAuth();
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const showInvite = couple !== null && !partnerOf(couple, user?.id) && canInvite(couple);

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
      <Pressable
        accessibilityRole="button"
        // Opened directly (for example a reload on web): home sends the person to the
        // right place for their state through the root guards.
        onPress={() => (router.canGoBack() ? router.back() : router.replace(HOME))}
        style={styles.back}
        testID="settings-back"
      >
        <Text style={styles.link}>{t('settings.back')}</Text>
      </Pressable>
      <Text style={styles.title} accessibilityRole="header">
        {t('settings.title')}
      </Text>
      {couple ? <CoupleSettings couple={couple} /> : null}
      {couple ? <StorageSettings coupleId={couple.id} /> : null}
      {couple && showInvite ? <InvitePanel couple={couple} /> : null}
      {user ? <ProfileSettings /> : null}
      <Text
        style={[styles.sectionTitle, couple || user ? styles.spaced : null]}
        accessibilityRole="header"
      >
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
      {user ? <AppearanceSettings /> : null}
      {user ? (
        <>
          <Text style={[styles.sectionTitle, styles.spaced]} accessibilityRole="header">
            {t('account.title')}
          </Text>
          <Text style={styles.optionLabel} testID="signed-in-as">
            {t('account.signedInAs', { email: user.email ?? '' })}
          </Text>
          <SignOutControl testID="sign-out" />
          <Button
            title={t('account.delete.button')}
            onPress={() => setDeleting(true)}
            variant="link"
            testID="delete-account"
          />
          <DeleteAccountDialog
            visible={deleting}
            partnerName={couple ? (partnerOf(couple, user.id)?.display_name ?? null) : null}
            onClose={() => setDeleting(false)}
          />
        </>
      ) : null}
    </ScrollView>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    container: {
      padding: 24,
      gap: 12,
    },
    back: { alignSelf: 'flex-start' },
    link: { color: colors.primary, fontSize: 16 },
    title: { fontSize: 28, fontWeight: '600', color: colors.text },
    sectionTitle: {
      fontSize: 14,
      fontWeight: '600',
      textTransform: 'uppercase',
      color: colors.muted,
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
      borderColor: colors.border,
    },
    optionSelected: {
      borderColor: colors.primary,
      backgroundColor: colors.tint,
    },
    radio: {
      width: 18,
      height: 18,
      borderRadius: 9,
      borderWidth: 2,
      borderColor: colors.border,
    },
    radioSelected: {
      borderColor: colors.primary,
      backgroundColor: colors.primary,
    },
    optionLabel: {
      fontSize: 16,
      color: colors.text,
    },
  });
