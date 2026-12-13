import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import { authErrorKey, type AuthErrorKey } from 'shared';

import { supabase } from '@/lib/supabase';

const CALLBACK_PATH = 'auth/callback';

/**
 * Starts Google sign-in. No scopes are passed, so Supabase asks only for
 * `openid email profile`. Resolves with an error key, or null when signed in, cancelled,
 * or (on web) when the page is leaving for Google.
 */
export async function signInWithGoogle(): Promise<AuthErrorKey | null> {
  if (!supabase) return 'auth.errors.generic';
  const redirectTo = Linking.createURL(CALLBACK_PATH);

  if (Platform.OS === 'web') {
    // The page goes to Google and comes back to auth/callback, which exchanges the code.
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    });
    return error ? authErrorKey(error.code) : null;
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) return authErrorKey(error.code);

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  // Cancel or dismiss: back to sign-in without a message.
  if (result.type !== 'success') return null;

  const { queryParams } = Linking.parse(result.url);
  const errorCode = queryParams?.error_code;
  if (typeof errorCode === 'string') return authErrorKey(errorCode);
  const code = queryParams?.code;
  if (typeof code !== 'string') return 'auth.errors.generic';

  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
  return exchangeError ? authErrorKey(exchangeError.code) : null;
}
