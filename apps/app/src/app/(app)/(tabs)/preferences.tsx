import { SettingsScreen } from '@/settings/SettingsScreen';

/** Settings as a member's tab: left through the other tabs, so it has no "Back". */
export default function SettingsTab() {
  return <SettingsScreen asTab />;
}
