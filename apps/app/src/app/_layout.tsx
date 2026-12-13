import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';

import { AccountBar, AuthProvider, useAccountLocaleSync, useAuth } from '@/auth';
import { LocaleProvider } from '@/i18n';
import { ThemeProvider } from '@/theme';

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
  useAccountLocaleSync();

  // LocaleProvider renders nothing until the language is known, so reaching this point
  // means only the session is left to wait for.
  useEffect(() => {
    if (!isLoading) void SplashScreen.hideAsync();
  }, [isLoading]);

  if (isLoading) return null;

  const signedIn = session !== null;
  const hasName = Boolean(profile?.display_name);
  const hasCouple = couple !== null;

  // Where each state belongs; a failed guard redirects there (route names of this Stack).
  const home = !signedIn ? AUTH : !hasName ? COMPLETE_PROFILE : hasCouple ? APP : ONBOARDING;

  return (
    <View style={{ flex: 1 }}>
      {signedIn ? <AccountBar /> : null}
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={signedIn && hasName && hasCouple} redirectTo={home}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && hasName && !hasCouple} redirectTo={home}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && !hasName} redirectTo={home}>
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
