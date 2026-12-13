import { Pressable, StyleSheet, Text, View } from 'react-native';

import {} from '@/components/form';
import { type Palette, useThemedStyles } from '@/theme';

interface Props<K extends string> {
  label: string;
  kinds: readonly K[];
  value: K;
  onChange: (kind: K) => void;
  nameOf: (kind: K) => string;
  testID?: string;
}

/** A row of choice chips; exactly one is selected. */
export function KindPicker<K extends string>({
  label,
  kinds,
  value,
  onChange,
  nameOf,
  testID,
}: Props<K>) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {kinds.map((kind) => {
          const selected = kind === value;
          return (
            <Pressable
              key={kind}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              onPress={() => onChange(kind)}
              testID={testID ? `${testID}-${kind}` : undefined}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                {nameOf(kind)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    field: { gap: 6, alignSelf: 'stretch' },
    label: { fontSize: 14, fontWeight: '600', color: colors.text },
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      paddingHorizontal: 12,
      paddingVertical: 6,
    },
    chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
    chipText: { fontSize: 15, color: colors.text },
    chipTextSelected: { color: colors.white },
  });
