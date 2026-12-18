import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { useAuth } from '@/auth';
import { Dialog } from '@/components/Dialog';
import { Button, ErrorText } from '@/components/form';
import { supabase } from '@/lib/supabase';
import { type Palette, useTheme, useThemedStyles } from '@/theme';

import { NOTIFICATIONS_SUPPORTED, readNotificationsOn, setNotificationsOn } from './notifications';

/**
 * react-native-web colors the thumb of a switch that is on with `activeThumbColor` (a
 * web-only prop missing from the React Native types) instead of `thumbColor`.
 */
const WEB_THUMB = (color: string) => ({ activeThumbColor: color }) as object;

type ProfileSetting = 'monthiversary' | 'email';
const MONTHIVERSARY: ProfileSetting = 'monthiversary';
const EMAIL: ProfileSetting = 'email';

interface RowProps {
  label: string;
  hint: string;
  value: boolean;
  disabled: boolean;
  onChange: (value: boolean) => void;
  testID: string;
}

function SettingRow({ label, hint, value, disabled, onChange, testID }: RowProps) {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.hint}>{hint}</Text>
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        disabled={disabled}
        onValueChange={onChange}
        trackColor={{ true: colors.primary, false: colors.tint }}
        thumbColor={colors.white}
        {...WEB_THUMB(colors.white)}
        testID={testID}
      />
    </View>
  );
}

/**
 * Settings section: the member's own mesversário and daily e-mail (on their profile) and
 * the notifications of this device (kept on the device; not on web).
 */
export function CelebrationSettings() {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const { user, profile, refreshProfile } = useAuth();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    if (!NOTIFICATIONS_SUPPORTED) return;
    let active = true;
    void readNotificationsOn().then((on) => {
      if (active) setNotifications(on);
    });
    return () => {
      active = false;
    };
  }, []);

  async function saveProfile(setting: ProfileSetting, value: boolean) {
    if (!supabase || !user) return;
    setBusy(true);
    setFailed(false);
    const changes =
      setting === 'monthiversary'
        ? { celebrate_monthiversary: value }
        : { celebration_email: value };
    const { error } = await supabase.from('profiles').update(changes).eq('id', user.id);
    if (!error) await refreshProfile();
    setFailed(error !== null);
    setBusy(false);
  }

  async function changeNotifications(on: boolean) {
    setBusy(true);
    setFailed(false);
    try {
      const result = await setNotificationsOn(on);
      setNotifications(result === 'on');
      setDenied(result === 'denied');
    } catch {
      setFailed(true);
    }
    setBusy(false);
  }

  return (
    <View style={styles.section} testID="celebration-settings">
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {t('settings.celebrations.title')}
      </Text>
      <SettingRow
        label={t('settings.celebrations.monthiversary')}
        hint={t('settings.celebrations.monthiversaryHint')}
        value={profile?.celebrate_monthiversary ?? true}
        disabled={busy}
        onChange={(value) => void saveProfile(MONTHIVERSARY, value)}
        testID="setting-monthiversary"
      />
      {NOTIFICATIONS_SUPPORTED ? (
        <SettingRow
          label={t('settings.celebrations.notifications')}
          hint={t('settings.celebrations.notificationsHint')}
          value={notifications}
          disabled={busy}
          onChange={(value) => void changeNotifications(value)}
          testID="setting-notifications"
        />
      ) : null}
      <SettingRow
        label={t('settings.celebrations.email')}
        hint={t('settings.celebrations.emailHint')}
        value={profile?.celebration_email ?? true}
        disabled={busy}
        onChange={(value) => void saveProfile(EMAIL, value)}
        testID="setting-celebration-email"
      />
      <ErrorText>{failed ? t('settings.celebrations.saveError') : null}</ErrorText>
      <Dialog
        visible={denied}
        title={t('settings.celebrations.permissionTitle')}
        onClose={() => setDenied(false)}
        testID="notifications-denied"
      >
        <Text style={styles.body}>{t('settings.celebrations.permissionBody')}</Text>
        <Button title={t('actions.close')} onPress={() => setDenied(false)} variant="secondary" />
      </Dialog>
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    section: { gap: 16 },
    sectionTitle: {
      fontSize: 14,
      fontWeight: '600',
      textTransform: 'uppercase',
      color: colors.muted,
    },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    text: { flex: 1, gap: 2 },
    label: { fontSize: 16, color: colors.text },
    hint: { fontSize: 14, color: colors.muted },
    body: { fontSize: 16, color: colors.text },
  });
