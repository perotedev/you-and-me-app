import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, Platform } from 'react-native';
import { createSupabaseClient, type TypedSupabaseClient } from 'shared';

import { envResult } from '@/lib/env';

// The web build also renders on the server, where there is no storage and no session.
const isServer = Platform.OS === 'web' && typeof window === 'undefined';

function createClient(): TypedSupabaseClient | null {
  if (!envResult.success) return null;
  const { EXPO_PUBLIC_SUPABASE_URL: url, EXPO_PUBLIC_SUPABASE_ANON_KEY: key } = envResult.data;
  return createSupabaseClient(url, key, {
    auth: {
      storage: isServer ? undefined : AsyncStorage,
      persistSession: !isServer,
      autoRefreshToken: !isServer,
      // auth/callback exchanges the code itself, on native and web alike.
      detectSessionInUrl: false,
      flowType: 'pkce',
    },
  });
}

/** The app's Supabase client, or null when the .env is missing (the home screen says so). */
export const supabase = createClient();

// On native, refresh the session only while the app is in the foreground.
if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      void supabase.auth.startAutoRefresh();
    } else {
      void supabase.auth.stopAutoRefresh();
    }
  });
}
