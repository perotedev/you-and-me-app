import * as Linking from 'expo-linking';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { authErrorKey, type AuthErrorKey } from 'shared';

import { useAuth } from '@/auth';
import { supabase } from '@/lib/supabase';
import { type Palette, useThemedStyles } from '@/theme';

const SIGN_IN = '/sign-in';

/** Supabase may report link errors in the URL fragment, which route params do not include. */
function fragmentParams(url: string | null): URLSearchParams {
  const hash = url?.split('#')[1];
  return new URLSearchParams(hash ?? '');
}

export default function AuthCallbackScreen() {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const router = useRouter();
  const { session } = useAuth();
  const params = useLocalSearchParams<{ code?: string; error?: string; error_code?: string }>();
  const nativeUrl = Linking.useLinkingURL();
  // Set only when the exchange itself fails.
  const [exchangeError, setExchangeError] = useState<AuthErrorKey | null>(null);
  // The exchange must run once: a code can only be used one time.
  const started = useRef(false);

  const url =
    Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.href : nativeUrl;
  const urlErrorCode = params.error_code ?? fragmentParams(url).get('error_code');
  const code = urlErrorCode ? undefined : params.code;
  // Google sign-in cancelled on the consent screen: no message, straight back to sign-in.
  const cancelled =
    !code &&
    (params.error ?? fragmentParams(url).get('error')) === 'access_denied' &&
    authErrorKey(urlErrorCode) === 'auth.errors.generic';

  useEffect(() => {
    if (!code || !supabase || started.current) return;
    started.current = true;
    void supabase.auth.exchangeCodeForSession(code).then(({ error }) => {
      if (error) setExchangeError(authErrorKey(error.code));
    });
  }, [code]);

  // An error in the link, or nothing to exchange (e.g. a reload), fails right away.
  const errorKey: AuthErrorKey | null = urlErrorCode
    ? authErrorKey(urlErrorCode)
    : !code || !supabase
      ? authErrorKey(null)
      : exchangeError;

  // Leave once the session is known; the guards then pick the name step or home.
  useEffect(() => {
    if (session) router.replace('/');
    else if (cancelled) router.replace(SIGN_IN);
  }, [session, cancelled, router]);

  if (!errorKey || session || cancelled) {
    return (
      <View style={styles.container}>
        <ActivityIndicator />
        <Text>{t('auth.callback.signingIn')}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('auth.callback.invalidTitle')}</Text>
      <Text style={styles.body} testID="callback-error">
        {t(errorKey)}
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.replace(SIGN_IN)}
        style={styles.button}
      >
        <Text style={styles.buttonText}>{t('auth.callback.backToSignIn')}</Text>
      </Pressable>
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
    title: { fontSize: 24, fontWeight: '600', textAlign: 'center' },
    body: { fontSize: 16, textAlign: 'center', maxWidth: 420 },
    button: {
      backgroundColor: colors.primary,
      borderRadius: 8,
      paddingHorizontal: 20,
      paddingVertical: 12,
    },
    buttonText: { color: colors.white, fontSize: 16, fontWeight: '600' },
  });
