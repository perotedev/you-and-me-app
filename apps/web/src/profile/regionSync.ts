import { useEffect } from 'react';

import { useAuth } from '@/auth/AuthProvider';
import { supabase } from '@/lib/supabase';
import { browserCountry, browserTimeZone, regionChanges } from '@/lib/region';

/**
 * Keeps `profiles.time_zone` and `profiles.country` equal to the browser's, so the daily
 * e-mail and the notifications go out at 9:00 local time with the right couple's day. Writes
 * only when a value changed; a failure is left for the next visit, without an error.
 */
export function useRegionSync(): void {
  const auth = useAuth();
  const userId = auth?.profile?.id ?? null;
  const storedZone = auth?.profile?.time_zone ?? null;
  const storedCountry = auth?.profile?.country ?? null;

  useEffect(() => {
    const client = supabase;
    if (!client || !userId) return;
    const changes = regionChanges(
      { time_zone: storedZone, country: storedCountry },
      { timeZone: browserTimeZone(), country: browserCountry() },
    );
    if (Object.keys(changes).length === 0) return;
    void (async () => {
      // Awaited: a query builder only runs once it is awaited.
      await client.from('profiles').update(changes).eq('id', userId);
    })();
  }, [userId, storedZone, storedCountry]);
}
