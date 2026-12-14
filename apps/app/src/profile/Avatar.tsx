import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import type { Profile } from '@/auth';
import { RemotePhoto } from '@/moments/RemotePhoto';
import { type Palette, useThemedStyles } from '@/theme';

import { useAvatarUrl } from './useAvatarUrl';

interface Props {
  profile: Pick<Profile, 'display_name' | 'avatar_path' | 'avatar_url'>;
  size: number;
  testID?: string;
}

/**
 * A round profile photo: the stored photo, else the Google picture, else the initial. A
 * skeleton shows while it loads, and the initial when it cannot be loaded.
 */
export function Avatar({ profile, size, testID }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const stored = useAvatarUrl(profile.avatar_path);
  const uri = profile.avatar_path ? stored.url : (profile.avatar_url ?? undefined);
  const cacheKey = profile.avatar_path ?? profile.avatar_url ?? '';
  // Which source failed: a new photo gets a new chance.
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const hasPhoto =
    (profile.avatar_path !== null || profile.avatar_url !== null) &&
    !stored.failed &&
    failedKey !== cacheKey;
  const round = { width: size, height: size, borderRadius: size / 2 };
  const label = t('profile.photoOf', { name: profile.display_name });

  if (!hasPhoto) {
    return (
      <View
        style={[round, styles.empty]}
        accessibilityRole="image"
        accessibilityLabel={label}
        testID={testID ? `${testID}-initial` : undefined}
      >
        <Text style={[styles.initial, { fontSize: size * 0.4 }]}>
          {profile.display_name.slice(0, 1).toUpperCase()}
        </Text>
      </View>
    );
  }

  return (
    <View accessibilityRole="image" accessibilityLabel={label} style={[round, styles.clip]}>
      <RemotePhoto
        uri={uri}
        cacheKey={cacheKey}
        onError={() => setFailedKey(cacheKey)}
        style={round}
        testID={testID}
      />
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    empty: { backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' },
    clip: { overflow: 'hidden' },
    initial: { fontWeight: '600', color: colors.primary },
  });
