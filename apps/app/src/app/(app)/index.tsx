import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { daysTogether } from 'shared';

import { useAuth } from '@/auth';
import { colors } from '@/components/form';
import { canInvite, InvitePanel, partnerOf } from '@/couple';
import { envResult } from '@/lib/env';

export default function HomeScreen() {
  const { t } = useTranslation();
  const { couple, user } = useAuth();

  // The guards only show this screen with a couple.
  if (!couple) return null;

  const partner = partnerOf(couple, user?.id);
  const days = daysTogether(couple.startedOn);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title} testID="couple-name">
        {couple.name}
      </Text>
      <Text style={styles.days} testID="days-together">
        {days === 0 ? t('home.firstDay') : t('home.daysTogether', { count: days })}
      </Text>

      {partner ? (
        <View style={styles.partner} testID="partner">
          {partner.avatar_url ? (
            <Image
              source={{ uri: partner.avatar_url }}
              style={styles.avatar}
              accessibilityIgnoresInvertColors
            />
          ) : (
            <View style={[styles.avatar, styles.avatarEmpty]}>
              <Text style={styles.initial}>{partner.display_name.slice(0, 1).toUpperCase()}</Text>
            </View>
          )}
          <Text style={styles.partnerName}>
            {t('home.withPartner', { name: partner.display_name })}
          </Text>
        </View>
      ) : canInvite(couple) ? (
        <>
          <Text style={styles.waiting}>{t('home.waitingForPartner')}</Text>
          <InvitePanel couple={couple} />
        </>
      ) : (
        <Text style={styles.waiting}>{t('couple.partnerLeft')}</Text>
      )}

      <Link href="/settings" style={styles.link}>
        {t('home.openSettings')}
      </Link>
      {!envResult.success && (
        // Developer diagnostics for a missing .env, not user-facing copy.
        <Text style={styles.warning}>
          {envResult.error.issues.map((issue) => issue.message).join('\n')}
        </Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 24,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  title: { fontSize: 32, fontWeight: '600', color: colors.text, textAlign: 'center' },
  days: { fontSize: 20, color: colors.primary },
  partner: { alignItems: 'center', gap: 8 },
  avatar: { width: 72, height: 72, borderRadius: 36 },
  avatarEmpty: { backgroundColor: '#e8eef7', alignItems: 'center', justifyContent: 'center' },
  initial: { fontSize: 28, fontWeight: '600', color: colors.primary },
  partnerName: { fontSize: 16, color: colors.text },
  waiting: { fontSize: 16, color: colors.muted, textAlign: 'center' },
  link: { color: colors.primary, fontSize: 16, padding: 8 },
  warning: { color: colors.error, textAlign: 'center' },
});
