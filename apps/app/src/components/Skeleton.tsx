import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme';

const PULSE_MS = 1100;
// Over the gallery's black backdrop: translucent white, faint and strong ends of the pulse.
const DARK_FAINT = 'rgba(255, 255, 255, 0.16)';
const DARK_STRONG = 'rgba(255, 255, 255, 0.3)';

interface Props {
  /** `light` on the app's screens, `dark` over the gallery's dark backdrop. */
  tone?: 'light' | 'dark';
  /** Stops the pulse, for example when the photo could not be loaded. */
  paused?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * A placeholder that fills its parent and pulses gently between two greys while something
 * loads. It stays opaque, so it is visible at every point of the pulse, and still (at the
 * stronger color) when the device asks for reduced motion or when `paused`.
 */
export function Skeleton({ tone = 'light', paused = false, style, testID }: Props) {
  const colors = useTheme();
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  // 0 is the faint end of the pulse, 1 the strong end (and the still color).
  const progress = useSharedValue(1);
  const still = paused || reduceMotion;
  const faint = tone === 'dark' ? DARK_FAINT : colors.skeleton;
  const strong = tone === 'dark' ? DARK_STRONG : colors.skeletonPulse;

  useEffect(() => {
    if (still) {
      cancelAnimation(progress);
      progress.set(1);
      return;
    }
    progress.set(0);
    progress.set(
      withRepeat(
        withTiming(1, { duration: PULSE_MS, easing: Easing.inOut(Easing.ease) }),
        -1,
        true,
      ),
    );
    return () => cancelAnimation(progress);
  }, [still, progress]);

  const pulse = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.get(), [0, 1], [faint, strong]),
  }));

  return (
    <Animated.View
      accessibilityLabel={t('media.loading')}
      aria-busy={!paused}
      style={[StyleSheet.absoluteFill, pulse, style]}
      testID={testID}
    />
  );
}
