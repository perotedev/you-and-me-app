import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatDate, type StoryEntry } from 'shared';

import { dateFromIso } from '@/components/dates';
import { ICONS } from '@/components/icons';
import { useLocale } from '@/i18n';
import { MOMENT, momentWhen } from '@/moments';
import { type Moment } from '@/moments/data';
import { RemotePhoto } from '@/photos';
import { type Palette, useTheme, useThemedStyles } from '@/theme';

import { type Milestone } from './data';
import { milestoneName } from './names';
import { MILESTONE } from './navigation';

/** Size of an entry's cover or icon, in points. */
const THUMB_PX = 56;

interface Props {
  entry: StoryEntry<Milestone, Moment>;
  /** Short-lived URLs of cover thumbnails, by media id. */
  coverUrls: Map<string, string>;
  /** True once the cover URLs were requested, so a missing one means it failed. */
  coversReady: boolean;
}

/**
 * A moment or a milestone as the timeline and the search results show it: cover or icon,
 * name, date or period, photo count, and a milestone's note. Opens the entry.
 */
export function EntryRow({ entry, coverUrls, coversReady }: Props) {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const { t } = useTranslation();
  const { formattingLocale } = useLocale();
  const router = useRouter();

  const isMoment = entry.kind === 'moment';
  const item = isMoment ? entry.moment : entry.milestone;
  const name = isMoment ? entry.moment.title : milestoneName(entry.milestone, t);
  const when = isMoment
    ? momentWhen(entry.moment, t, formattingLocale)
    : formatDate(dateFromIso(entry.milestone.happenedOn), 'long', formattingLocale);
  const testID = isMoment ? `story-moment-${item.id}` : `milestone-${item.id}`;
  const cover = item.photos[0];
  const coverUri = cover ? coverUrls.get(cover.id) : undefined;

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${name}, ${when}`}
      onPress={() =>
        router.push({ pathname: isMoment ? MOMENT : MILESTONE, params: { id: item.id } })
      }
      style={styles.entry}
      testID={testID}
    >
      <View style={styles.thumb}>
        {cover ? (
          <RemotePhoto
            uri={coverUri}
            cacheKey={`${cover.id}-thumb`}
            failed={coversReady && !coverUri}
            style={styles.thumbImage}
            testID={`${testID}-cover`}
          />
        ) : (
          <Ionicons
            name={isMoment ? ICONS.calendar : ICONS.milestone}
            size={24}
            color={colors.primary}
          />
        )}
      </View>
      <View style={styles.entryText}>
        <Text style={styles.entryTitle}>{name}</Text>
        <Text style={styles.muted}>{when}</Text>
        {item.photos.length > 0 ? (
          <Text style={styles.muted}>{t('moments.photoCount', { count: item.photos.length })}</Text>
        ) : null}
        {!isMoment && entry.milestone.note ? (
          <Text style={styles.note}>{entry.milestone.note}</Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    entry: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 10,
      borderRadius: 14,
      backgroundColor: colors.surface,
    },
    thumb: {
      width: THUMB_PX,
      height: THUMB_PX,
      borderRadius: 12,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.tint,
    },
    thumbImage: { width: '100%', height: '100%' },
    entryText: { flex: 1, gap: 2 },
    entryTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
    muted: { fontSize: 14, color: colors.muted },
    note: { fontSize: 15, color: colors.text },
  });
