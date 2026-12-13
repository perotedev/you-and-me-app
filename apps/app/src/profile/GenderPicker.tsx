import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GENDERS, type Gender, type ProfileGender } from 'shared';

import { type Palette, useThemedStyles } from '@/theme';

const LABEL_KEYS = {
  male: 'appearance.male',
  female: 'appearance.female',
  other: 'appearance.other',
} as const satisfies Record<Gender, string>;

interface GenderPickerProps {
  value: ProfileGender;
  /** Called with the tapped gender; tapping the selected one changes nothing. */
  onChange: (value: Gender) => void;
  /** Accessible name of the group. */
  label: string;
  disabled?: boolean;
  testID: string;
}

/** Three chips: Male, Female, Other. Once chosen, a gender can be changed but not cleared. */
export function GenderPicker({
  value,
  onChange,
  label,
  disabled = false,
  testID,
}: GenderPickerProps) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={styles.row}
      testID={testID}
    >
      {GENDERS.map((gender) => {
        const selected = gender === value;
        return (
          <Pressable
            key={gender}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected, disabled }}
            disabled={disabled}
            onPress={() => {
              if (!selected) onChange(gender);
            }}
            style={({ pressed }) => [
              styles.chip,
              selected && styles.chipSelected,
              (pressed || disabled) && styles.dimmed,
            ]}
            testID={`${testID}-${gender}`}
          >
            <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
              {t(LABEL_KEYS[gender])}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignSelf: 'stretch' },
    chip: {
      flexGrow: 1,
      alignItems: 'center',
      paddingVertical: 10,
      paddingHorizontal: 16,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
    },
    chipSelected: { borderColor: colors.primary, backgroundColor: colors.tint },
    chipText: { fontSize: 16, color: colors.text },
    chipTextSelected: { color: colors.primary, fontWeight: '600' },
    dimmed: { opacity: 0.6 },
  });
