import { StyleSheet, Text, View } from 'react-native';
import { localToday } from 'shared';

import type { DateFieldProps } from '@/components/dates';
import {} from '@/components/form';
import { type Palette, useTheme, useThemedStyles } from '@/theme';

/** Web: the browser's own date input, which also blocks dates after today. */
export function DateField({ label, value, onChange, error, testID }: DateFieldProps) {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <input
        type="date"
        aria-label={label}
        aria-invalid={error ? true : undefined}
        value={value}
        max={localToday()}
        onChange={(event) => onChange(event.target.value)}
        data-testid={testID}
        style={{
          border: `1px solid ${error ? colors.error : colors.border}`,
          borderRadius: 8,
          padding: '10px 12px',
          fontSize: 16,
          fontFamily: 'inherit',
          color: colors.text,
        }}
      />
      {error ? (
        <Text role="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    field: { gap: 6, alignSelf: 'stretch' },
    label: { fontSize: 14, fontWeight: '600', color: colors.text },
    error: { color: colors.error, fontSize: 14 },
  });
