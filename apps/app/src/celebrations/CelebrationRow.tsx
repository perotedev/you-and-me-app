import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { type Celebration, formatDate } from 'shared';

import { dateFromIso } from '@/components/dates';
import { ICONS, type IconName } from '@/components/icons';
import { useLocale } from '@/i18n';
import type { MediaItem } from '@/media';
import { MOMENT } from '@/moments';
import { RemotePhoto } from '@/photos';
import { MILESTONE, STORY } from '@/story';
import { type Palette, useTheme, useThemedStyles } from '@/theme';

import { celebrationText } from './text';

const THUMB_PX = 48;

const ICON_BY_TYPE: Record<Celebration['type'], IconName> = {
  couplesDay: 'couplesDay',
  anniversary: 'celebration',
  monthiversary: 'heart',
  days: 'dayCount',
  onThisDay: 'onThisDay',
};

interface Props {
  celebration: Celebration;
  /** The entry's cover, when it has photos. */
  cover?: MediaItem;
  coverUrls: Map<string, string>;
  coversReady: boolean;
  /** Shows the date under the text (upcoming dates). */
  showDate?: boolean;
}

/**
 * One celebration: cover or icon, its text and, for upcoming dates, the date. A moment or
 * milestone opens; a chapter's date opens the Story tab.
 */
export function CelebrationRow({ celebration, cover, coverUrls, coversReady, showDate }: Props) {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const { t } = useTranslation();
  const { formattingLocale } = useLocale();
  const router = useRouter();

  const text = celebrationText(celebration, t, formattingLocale);
  const date = showDate
    ? formatDate(dateFromIso(celebration.date), 'long', formattingLocale)
    : null;
  const entry = celebration.entry;
  const coverUri = cover ? coverUrls.get(cover.id) : undefined;
  const testID = `celebration-${celebration.key}`;

  function open() {
    if (!entry) return;
    if (entry.table === 'moment') router.push({ pathname: MOMENT, params: { id: entry.id } });
    else if (entry.table === 'milestone') {
      router.push({ pathname: MILESTONE, params: { id: entry.id } });
    } else router.navigate(STORY);
  }

  const content = (
    <>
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
          <Ionicons name={ICONS[ICON_BY_TYPE[celebration.type]]} size={22} color={colors.primary} />
        )}
      </View>
      <View style={styles.text}>
        <Text style={styles.title}>{text}</Text>
        {date ? <Text style={styles.muted}>{date}</Text> : null}
      </View>
    </>
  );

  return entry ? (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={date ? `${text}, ${date}` : text}
      onPress={open}
      style={styles.row}
      testID={testID}
    >
      {content}
    </Pressable>
  ) : (
    <View style={styles.row} testID={testID} accessible>
      {content}
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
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
    text: { flex: 1, gap: 2 },
    title: { fontSize: 16, fontWeight: '600', color: colors.text },
    muted: { fontSize: 14, color: colors.muted },
  });
