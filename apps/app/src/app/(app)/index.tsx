import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { formatDate } from 'shared';

import { useLocale } from '@/i18n';
import { envResult } from '@/lib/env';

export default function HomeScreen() {
  const { t } = useTranslation();
  const { formattingLocale } = useLocale();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('common.appName')}</Text>
      <Text style={styles.tagline}>{t('home.tagline')}</Text>
      <Text style={styles.today}>
        {t('home.today', { date: formatDate(new Date(), 'long', formattingLocale) })}
      </Text>
      <Link href="/settings" style={styles.link}>
        {t('home.openSettings')}
      </Link>
      {!envResult.success && (
        // Developer diagnostics for a missing .env, not user-facing copy.
        <Text style={styles.warning}>
          {envResult.error.issues.map((issue) => issue.message).join('\n')}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: '600',
  },
  tagline: {
    fontSize: 18,
  },
  today: {
    color: '#555',
  },
  link: {
    color: '#1a5fb4',
    fontSize: 16,
    padding: 8,
  },
  warning: {
    color: '#b42318',
    textAlign: 'center',
  },
});
