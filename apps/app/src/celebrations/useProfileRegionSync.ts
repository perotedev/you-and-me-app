import { useEffect } from 'react';

import { useAuth } from '@/auth';
import { supabase } from '@/lib/supabase';

import { deviceCountry, deviceTimeZone } from './device';

/**
 * Keeps `profiles.time_zone` and `profiles.country` equal to the device's, so the daily
 * celebration e-mail goes out at 9:00 local time with the right couple's day. Writes only
 * when a value changed; a failure is retried on the next sign-in or profile load.
 */
export function useProfileRegionSync(): void {
  const { profile } = useAuth();
  const userId = profile?.id ?? null;
  const storedZone = profile?.time_zone ?? null;
  const storedCountry = profile?.country ?? null;

  useEffect(() => {
    if (!supabase || !userId) return;
    const time_zone = deviceTimeZone();
    const country = deviceCountry();
    const changes: { time_zone?: string; country?: string } = {};
    if (time_zone && time_zone !== storedZone) changes.time_zone = time_zone;
    if (country && country !== storedCountry) changes.country = country;
    if (Object.keys(changes).length === 0) return;
    // The query runs only once it is awaited or `then` is called.
    void supabase
      .from('profiles')
      .update(changes)
      .eq('id', userId)
      .then(() => undefined);
  }, [userId, storedZone, storedCountry]);
}
