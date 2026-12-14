import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme';

const PULSE_MS = 900;
const DIM = 0.5;

interface Props {
  /** `light` on the app's screens, `dark` over the gallery's dark backdrop. */
  tone?: 'light' | 'dark';
  /** Stops the pulse, for example when the photo could not be loaded. */
  paused?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * A placeholder that fills its parent and pulses gently while something loads. It stays
 * still when the device asks for reduced motion or when `paused`.
 */
export function Skeleton({ tone = 'light', paused = false, style, testID }: Props) {
  const colors = useTheme();
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(1);
  const still = paused || reduceMotion;

  useEffect(() => {
    if (still) {
      cancelAnimation(opacity);
      opacity.set(1);
      return;
    }
    opacity.set(
      withRepeat(
        withTiming(DIM, { duration: PULSE_MS, easing: Easing.inOut(Easing.ease) }),
        -1,
        true,
      ),
    );
    return () => cancelAnimation(opacity);
  }, [still, opacity]);

  const pulse = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  const backgroundColor = tone === 'dark' ? DARK_TONE : colors.tint;

  return (
    <Animated.View
      accessibilityLabel={t('media.loading')}
      aria-busy={!paused}
      style={[StyleSheet.absoluteFill, { backgroundColor }, pulse, style]}
      testID={testID}
    />
  );
}

const DARK_TONE = 'rgba(255, 255, 255, 0.14)';
