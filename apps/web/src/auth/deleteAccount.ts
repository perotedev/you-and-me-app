import type { DeleteAccountRequest, DeleteAccountResponse } from 'shared';

import { supabase } from '@/lib/supabase';
import { turnOff } from '@/push/push';

/**
 * Asks the delete-account Edge Function to delete the signed-in person's own account.
 * Returns false when it did not happen, so the person can try again.
 */
export async function deleteAccount(): Promise<boolean> {
  if (!supabase) return false;
  const body: DeleteAccountRequest = { confirm: true };
  const { data, error } = await supabase.functions.invoke<DeleteAccountResponse>('delete-account', {
    body,
  });
  return !error && data?.deleted === true;
}

/**
 * After the account is gone: turns this device's notifications off and ends the session
 * here only, because the server session no longer exists.
 */
export async function leaveDeletedAccount(): Promise<void> {
  await turnOff().catch(() => undefined);
  await supabase?.auth.signOut({ scope: 'local' });
}
