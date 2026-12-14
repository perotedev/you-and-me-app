import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { daysTogether, formatDate } from 'shared';

import { useAuth } from '@/auth';
import { dateFromIso } from '@/components/dates';
import { SettingsLink } from '@/components/SettingsLink';
import {} from '@/components/form';
import { canInvite, InvitePanel, partnerOf } from '@/couple';
import { useLocale } from '@/i18n';
import { envResult } from '@/lib/env';
import { MOMENTS } from '@/moments';
import { Avatar } from '@/profile';
import { chapterName, STORY, useStory } from '@/story';
import { type Palette, useThemedStyles } from '@/theme';

const AVATAR_PX = 72;

export default function HomeScreen() {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const { couple, user, profile } = useAuth();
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
          <View style={styles.pair} testID="partner">
            {[profile ?? couple.members.find((member) => member.id === user?.id), partner].map(
              (person) =>
                person ? (
                  <View key={person.id} style={styles.person}>
                    <Avatar profile={person} size={AVATAR_PX} testID={`avatar-${person.id}`} />
                    <Text style={styles.partnerName} numberOfLines={1}>
                      {person.display_name}
                    </Text>
                  </View>
                ) : null,
            )}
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
    pair: { flexDirection: 'row', justifyContent: 'center', gap: 24 },
    person: { alignItems: 'center', gap: 8, maxWidth: 140 },
    partnerName: { fontSize: 16, color: colors.text },
    waiting: { fontSize: 16, color: colors.muted, textAlign: 'center' },
    links: { flexDirection: 'row', gap: 8 },
    link: { color: colors.primary, fontSize: 16, padding: 8 },
    warning: { color: colors.error, textAlign: 'center' },
  });
