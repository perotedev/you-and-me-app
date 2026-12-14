import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { IconButton } from '@/components/IconButton';
import { type Palette, useThemedStyles } from '@/theme';

/**
 * A centered, scrollable card with a title, used by the onboarding steps and the forms.
 * `topAction` sits above the card, at the top of the screen (for example the Settings
 * button); `onClose` shows a close icon there instead, for forms opened over a tab.
 */
export function CenteredScreen({
  title,
  subtitle,
  topAction,
  onClose,
  children,
}: {
  title: string;
  subtitle?: string;
  topAction?: React.ReactNode;
  onClose?: () => void;
  children: React.ReactNode;
}) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.flex}
    >
      {onClose ? (
        <View style={styles.closeRow}>
          <IconButton
            icon="close"
            label={t('actions.close')}
            onPress={onClose}
            testID="screen-close"
          />
        </View>
      ) : (
        topAction
      )}
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Card style={styles.card}>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          {subtitle ? <Text style={styles.body}>{subtitle}</Text> : null}
          {children}
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    closeRow: { flexDirection: 'row', paddingHorizontal: 12, paddingTop: 4 },
    container: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
    card: { width: '100%', maxWidth: 440, alignSelf: 'center', gap: 16, padding: 20 },
    title: { fontSize: 26, fontWeight: '700', color: colors.text, textAlign: 'center' },
    body: { fontSize: 16, color: colors.muted, textAlign: 'center' },
  });
