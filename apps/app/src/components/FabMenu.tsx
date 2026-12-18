import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { BackHandler, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { ICONS, type IconName } from '@/components/icons';
import { type Palette, useTheme, useThemedStyles } from '@/theme';

import { Fab, FAB_SIZE } from './Fab';

const FAB_MARGIN = 16;
const OPTION_GAP = 12;
const HARDWARE_BACK = 'hardwareBackPress';
const HIDDEN = 'no-hide-descendants';

export interface FabMenuOption {
  /** Translated name of the option. */
  label: string;
  icon: IconName;
  onPress: () => void;
  testID?: string;
}

interface Props {
  /** Translated name of the button, read by screen readers. */
  label: string;
  options: FabMenuOption[];
  testID?: string;
}

/**
 * The floating "+" button with a small menu of options above it. Tapping the button again,
 * tapping outside or pressing Back closes the menu; choosing an option closes it first.
 * Render it as the last child of a screen whose root view fills the screen.
 */
export function FabMenu({ label, options, testID }: Props) {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // The web has no Back button to listen to.
    if (!open || Platform.OS === 'web') return;
    const subscription = BackHandler.addEventListener(HARDWARE_BACK, () => {
      setOpen(false);
      return true;
    });
    return () => subscription.remove();
  }, [open]);

  return (
    <>
      {open ? (
        <Pressable
          accessibilityElementsHidden
          importantForAccessibility={HIDDEN}
          onPress={() => setOpen(false)}
          style={styles.backdrop}
          testID={testID ? `${testID}-backdrop` : undefined}
        />
      ) : null}
      {open ? (
        <View style={styles.options}>
          {options.map((option) => (
            <Pressable
              key={option.label}
              accessibilityRole="button"
              accessibilityLabel={option.label}
              onPress={() => {
                setOpen(false);
                option.onPress();
              }}
              style={({ pressed }) => [styles.option, pressed && styles.pressed]}
              testID={option.testID}
            >
              <Text style={styles.optionLabel}>{option.label}</Text>
              <View style={styles.optionIcon}>
                <Ionicons name={ICONS[option.icon]} size={22} color={colors.primary} />
              </View>
            </Pressable>
          ))}
        </View>
      ) : null}
      <Fab
        label={label}
        icon={open ? 'close' : 'add'}
        expanded={open}
        onPress={() => setOpen((value) => !value)}
        testID={testID}
      />
    </>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    backdrop: StyleSheet.absoluteFill,
    options: {
      position: 'absolute',
      right: FAB_MARGIN,
      bottom: FAB_MARGIN + FAB_SIZE + OPTION_GAP,
      alignItems: 'flex-end',
      gap: OPTION_GAP,
    },
    option: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingLeft: 16,
      paddingRight: 4,
      paddingVertical: 4,
      borderRadius: 24,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: colors.text,
      shadowOpacity: 0.15,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 },
      elevation: 3,
    },
    optionLabel: { fontSize: 16, fontWeight: '600', color: colors.text },
    optionIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.tint,
    },
    pressed: { opacity: 0.8 },
  });
