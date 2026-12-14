import { Redirect } from 'expo-router';

import { useAuth } from '@/auth';
import { SETTINGS_TAB, SettingsScreen } from '@/settings/SettingsScreen';

/**
 * Settings outside the tab bar: signed out, the first-access step and onboarding. A member
 * who opens it directly (a reload or a link) gets the Settings tab instead.
 */
export default function SettingsRoute() {
  const { couple } = useAuth();
  if (couple) return <Redirect href={SETTINGS_TAB} />;
  return <SettingsScreen />;
}
