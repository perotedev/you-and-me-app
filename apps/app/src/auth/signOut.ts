import type { useRouter } from 'expo-router';

import { supabase } from '@/lib/supabase';

const SIGN_IN = '/sign-in';

/**
 * Ends this device's session and goes to the sign-in screen. Anything unsaved on the
 * current screen is dropped; a save still in flight is neither awaited nor cancelled.
 */
export async function signOut(router: ReturnType<typeof useRouter>): Promise<void> {
  if (supabase) await supabase.auth.signOut({ scope: 'local' });
  router.replace(SIGN_IN);
}
