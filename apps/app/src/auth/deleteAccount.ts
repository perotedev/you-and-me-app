import type { useRouter } from 'expo-router';
import type { DeleteAccountRequest, DeleteAccountResponse } from 'shared';

import { supabase } from '@/lib/supabase';

const SIGN_IN = '/sign-in';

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
 * After the account is gone: ends this device's session (the server session no longer
 * exists, so only locally) and shows sign-in with the "account deleted" notice.
 */
export async function leaveDeletedAccount(router: ReturnType<typeof useRouter>): Promise<void> {
  if (supabase) await supabase.auth.signOut({ scope: 'local' });
  router.replace({ pathname: SIGN_IN, params: { deleted: '1' } });
}
