import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { AuthProvider, useAccountLocaleSync, useAuth } from '@/auth';
import { LocaleProvider } from '@/i18n';

void SplashScreen.preventAutoHideAsync();

const APP = '(app)';
const AUTH = '(auth)';
const COMPLETE_PROFILE = 'complete-profile';

export default function RootLayout() {
  return (
    <LocaleProvider>
      <AuthProvider>
        <RootStack />
        <StatusBar style="auto" />
      </AuthProvider>
    </LocaleProvider>
  );
}

function RootStack() {
  const { session, profile, isLoading } = useAuth();
  useAccountLocaleSync();

  // LocaleProvider renders nothing until the language is known, so reaching this point
  // means only the session is left to wait for.
  useEffect(() => {
    if (!isLoading) void SplashScreen.hideAsync();
  }, [isLoading]);

  if (isLoading) return null;

  const signedIn = session !== null;
  const hasName = Boolean(profile?.display_name);

  // Where each state belongs; a failed guard redirects there (route names of this Stack).
  const home = !signedIn ? AUTH : hasName ? APP : COMPLETE_PROFILE;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={signedIn && hasName} redirectTo={home}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && !hasName} redirectTo={home}>
        <Stack.Screen name="complete-profile" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn} redirectTo={home}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Screen name="settings" />
      <Stack.Screen name="auth/callback" />
    </Stack>
  );
}
