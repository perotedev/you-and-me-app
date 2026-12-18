import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { daysTogether, formatDate } from 'shared';

import { useAuth } from '@/auth';
import { TodayCard, useCelebrationNotifications, useCelebrations } from '@/celebrations';
import { Card } from '@/components/Card';
import { dateFromIso } from '@/components/dates';
import { Fab, FAB_CLEARANCE } from '@/components/Fab';
import { Button } from '@/components/form';
import { ICONS } from '@/components/icons';
import { canInvite, InvitePanel, partnerOf } from '@/couple';
import { useLocale } from '@/i18n';
import { envResult } from '@/lib/env';
import { MOMENT, momentWhen, useMoments } from '@/moments';
import { QUICK_ADD } from '@/photos';
import { Avatar } from '@/profile';
import { chapterName, STORY, useStory } from '@/story';
import { type Palette, useTheme, useThemedStyles } from '@/theme';

const AVATAR_PX = 72;
const HIDDEN = 'no-hide-descendants';
const HEART_PX = 22;
/** How many of the newest moments Home lists. */
const LATEST_COUNT = 3;

export default function HomeScreen() {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const { couple, user, profile } = useAuth();
  const { formattingLocale } = useLocale();
  const storyData = useStory();
  const { story } = storyData;
  const celebrations = useCelebrations(storyData);
  useCelebrationNotifications(celebrations);
  const { status: momentsStatus, moments } = useMoments();

  // The guards only show this screen with a couple.
  if (!couple) return null;

  const partner = partnerOf(couple, user?.id);
  const me = profile ?? couple.members.find((member) => member.id === user?.id);
  const days = daysTogether(couple.startedOn);
  const formatted = (iso: string) => formatDate(dateFromIso(iso), 'long', formattingLocale);
  const current = story.current;
  const latest = moments.slice(0, LATEST_COUNT);

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          {/* Both photos, or one with an empty place while the partner has not joined. */}
          <View style={styles.pair} testID={partner ? 'partner' : 'pair'}>
            {me ? (
              <View style={styles.person}>
                <Avatar profile={me} size={AVATAR_PX} testID={`avatar-${me.id}`} />
                <Text style={styles.partnerName} numberOfLines={1}>
                  {me.display_name}
                </Text>
              </View>
            ) : null}
            <Ionicons
              name={ICONS.heart}
              size={HEART_PX}
              color={colors.primary}
              style={styles.heart}
            />
            {partner ? (
              <View style={styles.person}>
                <Avatar profile={partner} size={AVATAR_PX} testID={`avatar-${partner.id}`} />
                <Text style={styles.partnerName} numberOfLines={1}>
                  {partner.display_name}
                </Text>
              </View>
            ) : (
              <View
                style={styles.person}
                accessibilityElementsHidden
                importantForAccessibility={HIDDEN}
                testID="avatar-empty"
              >
                <View style={styles.emptyAvatar}>
                  <Ionicons name={ICONS.person} size={AVATAR_PX / 2} color={colors.primary} />
                </View>
                {/* Keeps both photos on the same line as the names below them. */}
                <Text style={styles.partnerName}> </Text>
              </View>
            )}
          </View>
          <Text style={styles.title} accessibilityRole="header" testID="couple-name">
            {couple.name}
          </Text>
        </View>

        <View
          style={styles.counter}
          testID="days-together"
          accessible
          accessibilityLabel={
            days === 0 ? t('home.firstDay') : t('home.daysTogether', { count: days })
          }
        >
          {days === 0 ? (
            <Text style={styles.counterLabel}>{t('home.firstDay')}</Text>
          ) : (
            <>
              <Text style={styles.counterNumber}>{days.toLocaleString(formattingLocale)}</Text>
              <Text style={styles.counterLabel}>{t('home.daysLabel', { count: days })}</Text>
            </>
          )}
          <Text style={styles.counterSince}>
            {t('story.since', { date: formatted(couple.startedOn) })}
          </Text>
        </View>

        {partner ? null : canInvite(couple) ? (
          <Card>
            <Text style={styles.waiting}>
              {couple.hasFormerPartner
                ? t('couple.partnerLeftReinvite')
                : t('home.waitingForPartner')}
            </Text>
            <InvitePanel couple={couple} />
          </Card>
        ) : (
          <Card>
            <Text style={styles.waiting}>{t('couple.partnerLeft')}</Text>
          </Card>
        )}

        <TodayCard celebrations={celebrations} />

        {current ? (
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push(STORY)}
            testID="current-chapter"
          >
            <Card style={styles.row}>
              <View style={styles.rowIcon}>
                <Ionicons name={ICONS.chapter} size={22} color={colors.primary} />
              </View>
              <Text style={styles.rowText}>
                {t('story.currentChapter', {
                  name: chapterName(current, t),
                  date: formatted(current.startedOn),
                })}
              </Text>
              <Ionicons name={ICONS.next} size={20} color={colors.muted} />
            </Card>
          </Pressable>
        ) : null}

        <Card>
          <View style={styles.cardHeader}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              {t('home.latest')}
            </Text>
            {moments.length > 0 ? (
              <Button
                title={t('home.seeAll')}
                onPress={() => router.navigate(STORY)}
                variant="link"
                testID="see-all-moments"
              />
            ) : null}
          </View>
          {momentsStatus === 'ready' && latest.length === 0 ? (
            <Text style={styles.waiting}>{t('home.noMoments')}</Text>
          ) : null}
          {latest.map((moment) => (
            <Pressable
              key={moment.id}
              accessibilityRole="link"
              onPress={() => router.push({ pathname: MOMENT, params: { id: moment.id } })}
              style={styles.momentRow}
              testID={`home-moment-${moment.id}`}
            >
              <View style={styles.rowIcon}>
                <Ionicons name={ICONS.calendar} size={20} color={colors.primary} />
              </View>
              <View style={styles.momentText}>
                <Text style={styles.momentTitle} numberOfLines={1}>
                  {moment.title}
                </Text>
                <Text style={styles.muted}>{momentWhen(moment, t, formattingLocale)}</Text>
              </View>
            </Pressable>
          ))}
        </Card>

        {!envResult.success && (
          // Developer diagnostics for a missing .env, not user-facing copy.
          <Text style={styles.warning}>
            {envResult.error.issues.map((issue) => issue.message).join('\n')}
          </Text>
        )}
      </ScrollView>
      <Fab
        label={t('actions.addPhotos')}
        onPress={() => router.push(QUICK_ADD)}
        testID="fab-add-photos"
      />
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: { flex: 1 },
    container: {
      gap: 16,
      padding: 16,
      paddingBottom: FAB_CLEARANCE,
      maxWidth: 560,
      width: '100%',
      alignSelf: 'center',
    },
    header: { alignItems: 'center', gap: 12, paddingTop: 8 },
    title: { fontSize: 26, fontWeight: '700', color: colors.text, textAlign: 'center' },
    pair: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-start', gap: 16 },
    // Centered on the photos, not on the photos and names.
    heart: { marginTop: (AVATAR_PX - HEART_PX) / 2 },
    emptyAvatar: {
      width: AVATAR_PX,
      height: AVATAR_PX,
      borderRadius: AVATAR_PX / 2,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.tint,
      borderWidth: 2,
      borderStyle: 'dashed',
      borderColor: colors.primary,
    },
    person: { alignItems: 'center', gap: 6, maxWidth: 120 },
    partnerName: { fontSize: 15, color: colors.text },
    counter: {
      alignItems: 'center',
      gap: 2,
      paddingVertical: 24,
      paddingHorizontal: 16,
      borderRadius: 20,
      backgroundColor: colors.primary,
    },
    counterNumber: { fontSize: 56, fontWeight: '800', color: colors.white },
    counterLabel: { fontSize: 18, fontWeight: '600', color: colors.white, textAlign: 'center' },
    counterSince: { fontSize: 14, color: colors.white, marginTop: 6 },
    waiting: { fontSize: 16, color: colors.muted, textAlign: 'center' },
    row: { flexDirection: 'row', alignItems: 'center' },
    rowIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.tint,
    },
    rowText: { flex: 1, fontSize: 16, color: colors.text },
    cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    sectionTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
    momentRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    momentText: { flex: 1, gap: 2 },
    momentTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
    muted: { fontSize: 14, color: colors.muted },
    warning: { color: colors.error, textAlign: 'center' },
  });
