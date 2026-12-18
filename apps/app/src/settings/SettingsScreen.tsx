import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LOCALE_NAMES, SUPPORTED_LOCALES, type LocaleChoice } from 'shared';

import { DeleteAccountDialog, SignOutControl, useAuth } from '@/auth';
import { CelebrationSettings } from '@/celebrations';
import { canInvite, CoupleSettings, InvitePanel, partnerOf } from '@/couple';
import { Card } from '@/components/Card';
import { Button } from '@/components/form';
import { IconButton } from '@/components/IconButton';
import { useLocale } from '@/i18n';
import { StorageSettings } from '@/media';
import { AppearanceSettings, ProfileSettings } from '@/profile';
import { type Palette, useThemedStyles } from '@/theme';

const HOME = '/';
/** The member's Settings tab; `/settings` stays for everyone without a couple. */
export const SETTINGS_TAB = '/preferences';

interface Props {
  /** Shown as a member's tab, which is left through the tab bar: no "Back". */
  asTab?: boolean;
}

export function SettingsScreen({ asTab = false }: Props) {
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
      <View style={styles.header}>
        {asTab ? null : (
          <IconButton
            icon="back"
            label={t('settings.back')}
            // Opened directly (for example a reload on web): home sends the person to the
            // right place for their state through the root guards.
            onPress={() => (router.canGoBack() ? router.back() : router.replace(HOME))}
            testID="settings-back"
          />
        )}
        <Text style={styles.title} accessibilityRole="header">
          {t('settings.title')}
        </Text>
      </View>
      {couple ? (
        <Card>
          <CoupleSettings couple={couple} />
        </Card>
      ) : null}
      {couple ? (
        <Card>
          <StorageSettings coupleId={couple.id} />
        </Card>
      ) : null}
      {couple && showInvite ? (
        <Card>
          <InvitePanel couple={couple} />
        </Card>
      ) : null}
      {user ? (
        <Card>
          <ProfileSettings />
        </Card>
      ) : null}
      <Card>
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
      </Card>
      {user ? (
        <Card>
          <AppearanceSettings />
        </Card>
      ) : null}
      {user && couple ? (
        <Card>
          <CelebrationSettings />
        </Card>
      ) : null}
      {user ? (
        <Card>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            {t('account.title')}
          </Text>
          <Text style={styles.optionLabel} testID="signed-in-as">
            {t('account.signedInAs', { email: user.email ?? '' })}
          </Text>
          <SignOutControl testID="sign-out" />
          <Button
            title={t('account.delete.button')}
            icon="delete"
            onPress={() => setDeleting(true)}
            variant="link"
            testID="delete-account"
          />
          <DeleteAccountDialog
            visible={deleting}
            partnerName={couple ? (partnerOf(couple, user.id)?.display_name ?? null) : null}
            onClose={() => setDeleting(false)}
          />
        </Card>
      ) : null}
    </ScrollView>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    container: {
      padding: 16,
      gap: 16,
      maxWidth: 560,
      width: '100%',
      alignSelf: 'center',
    },
    header: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44 },
    title: { fontSize: 28, fontWeight: '700', color: colors.text },
    sectionTitle: {
      fontSize: 14,
      fontWeight: '600',
      textTransform: 'uppercase',
      color: colors.muted,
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
