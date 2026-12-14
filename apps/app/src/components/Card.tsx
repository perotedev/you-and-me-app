import { Platform, StyleSheet, View, type ViewProps } from 'react-native';

import { type Palette, useThemedStyles } from '@/theme';

/** A white rounded card on the tinted screen background: how the app groups content. */
export function Card({ style, ...props }: ViewProps) {
  const styles = useThemedStyles(makeStyles);
  return <View style={[styles.card, style]} {...props} />;
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    card: {
      alignSelf: 'stretch',
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: 16,
      gap: 12,
      ...Platform.select({
        // A hairline reads better than a shadow in browsers.
        web: { borderWidth: 1, borderColor: colors.tint },
        default: {
          shadowColor: colors.text,
          shadowOpacity: 0.06,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 2 },
          elevation: 2,
        },
      }),
    },
  });
