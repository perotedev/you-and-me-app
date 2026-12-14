import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { daysTogether, formatDate } from 'shared';

import { useAuth } from '@/auth';
import { dateFromIso } from '@/components/dates';
import { SettingsLink } from '@/components/SettingsLink';
import {} from '@/components/form';
import { canInvite, InvitePanel, partnerOf } from '@/couple';
import { useLocale } from '@/i18n';
import { envResult } from '@/lib/env';
import { MOMENTS } from '@/moments';
import { chapterName, STORY, useStory } from '@/story';
import { type Palette, useThemedStyles } from '@/theme';

export default function HomeScreen() {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const { couple, user } = useAuth();
  const { formattingLocale } = useLocale();
  const { story } = useStory();

  // The guards only show this screen with a couple.
  if (!couple) return null;

  const partner = partnerOf(couple, user?.id);
  const days = daysTogether(couple.startedOn);
  const current = story.current;
  const currentChapter = current
    ? t('story.currentChapter', {
        name: chapterName(current, t),
        date: formatDate(dateFromIso(current.startedOn), 'long', formattingLocale),
      })
    : null;

  return (
    <View style={styles.screen}>
      <SettingsLink />
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title} testID="couple-name">
          {couple.name}
        </Text>
        <Text style={styles.days} testID="days-together">
          {days === 0 ? t('home.firstDay') : t('home.daysTogether', { count: days })}
        </Text>

        {currentChapter ? (
          <Text style={styles.chapter} testID="current-chapter">
            {currentChapter}
          </Text>
        ) : null}
        <View style={styles.links}>
          <Link href={STORY} style={styles.link} testID="open-story">
            {t('story.open')}
          </Link>
          <Link href={MOMENTS} style={styles.link} testID="open-moments">
            {t('moments.open')}
          </Link>
        </View>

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
            <Text style={styles.waiting}>
              {couple.hasFormerPartner
                ? t('couple.partnerLeftReinvite')
                : t('home.waitingForPartner')}
            </Text>
            <InvitePanel couple={couple} />
          </>
        ) : (
          <Text style={styles.waiting}>{t('couple.partnerLeft')}</Text>
        )}

        {!envResult.success && (
          // Developer diagnostics for a missing .env, not user-facing copy.
          <Text style={styles.warning}>
            {envResult.error.issues.map((issue) => issue.message).join('\n')}
          </Text>
        )}
      </ScrollView>
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: { flex: 1 },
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
    chapter: { fontSize: 16, color: colors.text, textAlign: 'center' },
    partner: { alignItems: 'center', gap: 8 },
    avatar: { width: 72, height: 72, borderRadius: 36 },
    avatarEmpty: { backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' },
    initial: { fontSize: 28, fontWeight: '600', color: colors.primary },
    partnerName: { fontSize: 16, color: colors.text },
    waiting: { fontSize: 16, color: colors.muted, textAlign: 'center' },
    links: { flexDirection: 'row', gap: 8 },
    link: { color: colors.primary, fontSize: 16, padding: 8 },
    warning: { color: colors.error, textAlign: 'center' },
  });
