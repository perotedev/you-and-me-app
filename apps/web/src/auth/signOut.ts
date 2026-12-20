import { supabase } from '@/lib/supabase';
import { turnOff } from '@/push/push';

/** Signing out also turns this device's notifications off, so they stop with the session. */
export async function signOut(): Promise<void> {
  await turnOff().catch(() => undefined);
  await supabase?.auth.signOut();
}
