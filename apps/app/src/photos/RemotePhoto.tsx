import { Image, type ImageContentFit } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Skeleton } from '@/components/Skeleton';

const MEMORY = 'memory';
const FADE_MS = 150;
const LOADED = 'loaded';
const FAILED = 'error';
const LOADING = 'loading';

interface Props {
  /** Short-lived link; undefined while the link is being fetched. */
  uri: string | undefined;
  /** Stable key for the in-memory cache, since links change every time they are fetched. */
  cacheKey: string;
  /** Shown while `uri` loads, for example the thumbnail under a full-size photo. */
  placeholderUri?: string;
  /** The link request failed: keep the placeholder still. */
  failed?: boolean;
  contentFit?: ImageContentFit;
  tone?: 'light' | 'dark';
  style?: StyleProp<ViewStyle>;
  /** The image could not be loaded, for example to show a fallback instead. */
  onError?: () => void;
  testID?: string;
}

type Status = typeof LOADING | typeof LOADED | typeof FAILED;

/**
 * A stored photo with a skeleton in its place until it is on screen. Photos are cached in
 * memory only, never on disk.
 */
export function RemotePhoto({
  uri,
  cacheKey,
  placeholderUri,
  failed = false,
  contentFit = 'cover',
  tone = 'light',
  style,
  onError,
  testID,
}: Props) {
  // Status belongs to one link; a new link starts loading again.
  const [loaded, setLoaded] = useState<{ uri: string; status: Status } | null>(null);
  const status: Status = uri && loaded?.uri === uri ? loaded.status : LOADING;

  return (
    <View style={style} testID={testID}>
      {status === LOADED ? null : (
        <Skeleton
          tone={tone}
          paused={failed || status === FAILED}
          testID={testID ? `${testID}-skeleton` : undefined}
        />
      )}
      {uri ? (
        <Image
          source={{ uri, cacheKey }}
          placeholder={placeholderUri ? { uri: placeholderUri } : undefined}
          placeholderContentFit={contentFit}
          contentFit={contentFit}
          cachePolicy={MEMORY}
          transition={FADE_MS}
          accessibilityIgnoresInvertColors
          onLoad={() => setLoaded({ uri, status: LOADED })}
          onError={() => {
            setLoaded({ uri, status: FAILED });
            onError?.();
          }}
          style={StyleSheet.absoluteFill}
          testID={testID ? `${testID}-image` : undefined}
        />
      ) : null}
    </View>
  );
}
