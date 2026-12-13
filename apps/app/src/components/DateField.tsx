import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatDate, localToday } from 'shared';

import { dateFromIso, type DateFieldProps } from '@/components/dates';
import {} from '@/components/form';
import { useLocale } from '@/i18n';
import { type Palette, useThemedStyles } from '@/theme';

/** A labelled date picker (iOS and Android); future dates cannot be chosen. */
export function DateField({ label, value, onChange, error, testID }: DateFieldProps) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const { formattingLocale } = useLocale();
  const [open, setOpen] = useState(false);
  const today = dateFromIso(localToday());
  const shown = value
    ? formatDate(dateFromIso(value), 'long', formattingLocale)
    : t('couple.chooseDate');
  // iOS shows the calendar in place; Android opens its own dialog.
  const display = Platform.OS === 'ios' ? 'inline' : 'default';

  function onPick(event: DateTimePickerEvent, date?: Date) {
    // Android shows a dialog that closes itself; iOS shows the picker inline until done.
    if (Platform.OS === 'android') setOpen(false);
    if (event.type === 'set' && date) onChange(localToday(date));
  }

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => setOpen((current) => !current)}
        style={[styles.input, error ? styles.inputError : null]}
        testID={testID}
      >
        <Text style={value ? styles.value : styles.placeholder}>{shown}</Text>
      </Pressable>
      {open ? (
        <DateTimePicker
          mode="date"
          display={display}
          value={value ? dateFromIso(value) : today}
          maximumDate={today}
          locale={formattingLocale}
          onChange={onPick}
        />
      ) : null}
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
    input: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    inputError: { borderColor: colors.error },
    value: { fontSize: 16, color: colors.text },
    placeholder: { fontSize: 16, color: colors.muted },
    error: { color: colors.error, fontSize: 14 },
  });
