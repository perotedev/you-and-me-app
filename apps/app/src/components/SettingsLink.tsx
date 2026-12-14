import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { IconButton } from '@/components/IconButton';

const SETTINGS = '/settings';

/**
 * The Settings icon at the top end of a screen: the way to Settings (and "Sign out") from
 * the screens without a tab bar (the first-access step and onboarding).
 */
export function SettingsLink() {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <View style={styles.row}>
      <IconButton
        icon="settings"
        label={t('actions.settings')}
        onPress={() => router.push(SETTINGS)}
        testID="open-settings"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 12, paddingTop: 4 },
});
