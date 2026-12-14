import Ionicons from '@expo/vector-icons/Ionicons';
import { Platform, Pressable, StyleSheet } from 'react-native';

import { ICONS, type IconName } from '@/components/icons';
import { type Palette, useTheme, useThemedStyles } from '@/theme';

/** The smallest touch area for an icon-only action, in points. */
export const ICON_BUTTON_SIZE = 44;
const TOOLTIP_ATTRIBUTE = 'title';

/** The browser element behind a Pressable on web. */
interface WebElement {
  setAttribute: (name: string, value: string) => void;
}

interface Props {
  icon: IconName;
  /** Translated name of the action: read by screen readers and shown as a tooltip on web. */
  label: string;
  onPress: () => void;
  /** `accent` for actions, `muted` for quiet ones, `onDark` over photos. */
  tone?: 'accent' | 'muted' | 'onDark';
  disabled?: boolean;
  testID?: string;
}

/** An icon-only action with an accessible label and a 44 by 44 point touch area. */
export function IconButton({
  icon,
  label,
  onPress,
  tone = 'accent',
  disabled = false,
  testID,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const color = tone === 'accent' ? colors.primary : tone === 'muted' ? colors.muted : colors.white;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}
      // On web the label is also the tooltip; react-native-web does not forward `title`.
      ref={(node) => {
        if (Platform.OS === 'web' && node) {
          (node as unknown as WebElement).setAttribute(TOOLTIP_ATTRIBUTE, label);
        }
      }}
      style={({ pressed }) => [styles.button, (pressed || disabled) && styles.dimmed]}
      testID={testID}
    >
      <Ionicons name={ICONS[icon]} size={24} color={color} />
    </Pressable>
  );
}

const makeStyles = (_colors: Palette) =>
  StyleSheet.create({
    button: {
      minWidth: ICON_BUTTON_SIZE,
      minHeight: ICON_BUTTON_SIZE,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: ICON_BUTTON_SIZE / 2,
    },
    dimmed: { opacity: 0.5 },
  });
