import { Stack } from 'expo-router';

import { useTheme } from '@/theme';

/** A header-less stack whose screens draw on the palette's tinted background. */
export function ThemedStack() {
  const colors = useTheme();
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    />
  );
}
