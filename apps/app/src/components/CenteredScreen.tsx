import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import {} from '@/components/form';
import { type Palette, useThemedStyles } from '@/theme';

/**
 * A centered, scrollable column with a title, used by the onboarding steps. `topAction`
 * sits above the column, at the top of the screen (for example the Settings link).
 */
export function CenteredScreen({
  title,
  subtitle,
  topAction,
  children,
}: {
  title: string;
  subtitle?: string;
  topAction?: React.ReactNode;
  children: React.ReactNode;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.flex}
    >
      {topAction}
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.body}>{subtitle}</Text> : null}
          {children}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    container: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
    card: { width: '100%', maxWidth: 420, gap: 16, alignItems: 'stretch' },
    title: { fontSize: 28, fontWeight: '600', color: colors.text, textAlign: 'center' },
    body: { fontSize: 16, color: colors.muted, textAlign: 'center' },
  });
