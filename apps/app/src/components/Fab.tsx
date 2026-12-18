import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet } from 'react-native';

import { ICONS, type IconName } from '@/components/icons';
import { type Palette, useTheme, useThemedStyles } from '@/theme';

export const FAB_SIZE = 56;
const FAB_MARGIN = 16;
/** Bottom padding a list needs so its last item stays visible above the button. */
export const FAB_CLEARANCE = FAB_SIZE + FAB_MARGIN * 2;

interface Props {
  /** Translated name of the action, read by screen readers. */
  label: string;
  onPress: () => void;
  icon?: IconName;
  /** Whether the menu this button opens is open, for screen readers. */
  expanded?: boolean;
  testID?: string;
}

/** The round floating button at the bottom end of a screen, above the tab bar. */
export function Fab({ label, onPress, icon = 'add', expanded, testID }: Props) {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      onPress={onPress}
      style={({ pressed }) => [styles.fab, pressed && styles.pressed]}
      testID={testID}
    >
      <Ionicons name={ICONS[icon]} size={30} color={colors.white} />
    </Pressable>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    fab: {
      position: 'absolute',
      right: FAB_MARGIN,
      bottom: FAB_MARGIN,
      width: FAB_SIZE,
      height: FAB_SIZE,
      borderRadius: FAB_SIZE / 2,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primary,
      shadowColor: colors.text,
      shadowOpacity: 0.2,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 4 },
      elevation: 4,
    },
    pressed: { opacity: 0.8 },
  });
