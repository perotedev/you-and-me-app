import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthProvider, useAccountLocaleSync, useAuth } from '@/auth';
import { useProfileRegionSync } from '@/celebrations/useProfileRegionSync';
import { LocaleProvider } from '@/i18n';
import { ThemeProvider, useTheme } from '@/theme';

void SplashScreen.preventAutoHideAsync();

const APP = '(app)';
const AUTH = '(auth)';
const COMPLETE_PROFILE = 'complete-profile';
const ONBOARDING = 'onboarding';

export default function RootLayout() {
  return (
    <LocaleProvider>
      <AuthProvider>
        <ThemeProvider>
          <RootStack />
          <StatusBar style="auto" />
        </ThemeProvider>
      </AuthProvider>
    </LocaleProvider>
  );
}

function RootStack() {
  const { session, profile, couple, isLoading } = useAuth();
  const insets = useSafeAreaInsets();
  const colors = useTheme();
  useAccountLocaleSync();
  useProfileRegionSync();

  // LocaleProvider renders nothing until the language is known, so reaching this point
  // means only the session is left to wait for.
  useEffect(() => {
    if (!isLoading) void SplashScreen.hideAsync();
  }, [isLoading]);

  if (isLoading) return null;

  const signedIn = session !== null;
  // The first-access step asks for both the name and the gender.
  const profileComplete = Boolean(profile?.display_name) && Boolean(profile?.gender);
  const hasCouple = couple !== null;

  // Where each state belongs; a failed guard redirects there (route names of this Stack).
  const home = !signedIn
    ? AUTH
    : !profileComplete
      ? COMPLETE_PROFILE
      : hasCouple
        ? APP
        : ONBOARDING;

  return (
    // Every screen starts below the status bar and notch.
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: colors.background }}>
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
      >
        <Stack.Protected guard={signedIn && profileComplete && hasCouple} redirectTo={home}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && profileComplete && !hasCouple} redirectTo={home}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && !profileComplete} redirectTo={home}>
          <Stack.Screen name="complete-profile" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn} redirectTo={home}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Screen name="settings" />
        <Stack.Screen name="auth/callback" />
        <Stack.Screen name="invite/[code]" />
      </Stack>
    </View>
  );
}
