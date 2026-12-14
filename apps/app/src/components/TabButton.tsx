import Ionicons from '@expo/vector-icons/Ionicons';
import type { TabTriggerSlotProps } from 'expo-router/ui';
import { Pressable, StyleSheet, Text } from 'react-native';

import { ICONS, type IconName } from '@/components/icons';
import { type Palette, useTheme, useThemedStyles } from '@/theme';

// The trigger's ref targets a View; this button needs none of its own.
interface Props extends Omit<TabTriggerSlotProps, 'ref'> {
  icon: IconName;
  iconSelected: IconName;
  label: string;
}

/** One tab of the tab bar: icon and label, in the accent color when selected. */
export function TabButton({ icon, iconSelected, label, isFocused, ...props }: Props) {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const color = isFocused ? colors.primary : colors.muted;
  return (
    <Pressable
      {...props}
      role="tab"
      aria-label={label}
      aria-selected={Boolean(isFocused)}
      style={styles.tab}
    >
      <Ionicons name={ICONS[isFocused ? iconSelected : icon]} size={24} color={color} />
      <Text style={[styles.label, { color }, isFocused && styles.selected]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const makeStyles = (_colors: Palette) =>
  StyleSheet.create({
    tab: {
      flex: 1,
      minHeight: 56,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
      paddingVertical: 6,
    },
    label: { fontSize: 12 },
    selected: { fontWeight: '600' },
  });
