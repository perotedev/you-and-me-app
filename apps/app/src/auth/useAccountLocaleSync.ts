import { useEffect } from 'react';

import { useLocale } from '@/i18n';
import { supabase } from '@/lib/supabase';

import { useAuth } from './AuthProvider';

/**
 * Keeps the account language equal to the app language: on sign-in and whenever the
 * language changes while signed in. This is the only write path; a database trigger mirrors
 * it into `profiles.locale`, and auth e-mails read the same metadata.
 */
export function useAccountLocaleSync(): void {
  const { user } = useAuth();
  const { locale } = useLocale();
  const accountLocale: unknown = user?.user_metadata.locale;
  const signedIn = user !== null;

  useEffect(() => {
    if (!supabase || !signedIn || accountLocale === locale) return;
    // A failure is retried on the next sign-in or language change.
    void supabase.auth.updateUser({ data: { locale } });
  }, [signedIn, accountLocale, locale]);
}
