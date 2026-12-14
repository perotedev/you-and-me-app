import Ionicons from '@expo/vector-icons/Ionicons';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { ICONS, type IconName } from '@/components/icons';
import { type Palette, useTheme, useThemedStyles } from '@/theme';

interface FieldProps extends TextInputProps {
  label: string;
  error?: string | null;
}

/** A labelled text input with an optional error line below it. */
export function Field({ label, error, style, ...inputProps }: FieldProps) {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        style={[styles.input, error ? styles.inputError : null, style]}
        {...inputProps}
      />
      {error ? (
        <Text role="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'link';
  /** Shown before the text. */
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  testID?: string;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  loading = false,
  testID,
}: ButtonProps) {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && styles.primary,
        variant === 'secondary' && styles.secondary,
        variant === 'link' && styles.linkButton,
        (pressed || inactive) && styles.dimmed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? colors.white : colors.primary} />
      ) : (
        <View style={styles.buttonContent}>
          {icon ? (
            <Ionicons
              name={ICONS[icon]}
              size={20}
              color={variant === 'primary' ? colors.white : colors.primary}
            />
          ) : null}
          <Text
            style={[
              styles.buttonText,
              variant === 'primary' ? styles.primaryText : styles.secondaryText,
            ]}
          >
            {title}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

export function ErrorText({ children }: { children: string | null | undefined }) {
  const styles = useThemedStyles(makeStyles);
  if (!children) return null;
  return (
    <Text role="alert" style={styles.error}>
      {children}
    </Text>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    field: { gap: 6, alignSelf: 'stretch' },
    label: { fontSize: 14, fontWeight: '600', color: colors.text },
    input: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      backgroundColor: colors.surface,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 16,
      color: colors.text,
    },
    inputError: { borderColor: colors.error },
    error: { color: colors.error, fontSize: 14 },
    button: {
      alignSelf: 'stretch',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 12,
      minHeight: 46,
      paddingHorizontal: 16,
    },
    primary: { backgroundColor: colors.primary },
    secondary: { borderWidth: 1, borderColor: colors.primary, backgroundColor: colors.surface },
    buttonContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    linkButton: { minHeight: 36 },
    dimmed: { opacity: 0.6 },
    buttonText: { fontSize: 16, fontWeight: '600' },
    primaryText: { color: colors.white },
    secondaryText: { color: colors.primary },
  });
