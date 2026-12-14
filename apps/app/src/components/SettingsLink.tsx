import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { type Palette, useThemedStyles } from '@/theme';

const SETTINGS = '/settings';

/**
 * "Settings" at the top end of a screen: the way to Settings (and "Sign out") from the
 * screens that have no other way out.
 */
export function SettingsLink() {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  return (
    <View style={styles.row}>
      <Link href={SETTINGS} style={styles.link} testID="open-settings">
        {t('settings.open')}
      </Link>
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    row: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 12 },
    link: { color: colors.primary, fontSize: 16, padding: 8 },
  });
