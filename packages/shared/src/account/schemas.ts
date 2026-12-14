// Imports nothing but zod: the delete-account Edge Function (Deno) runs a copy of this file
// from supabase/functions/_shared. After editing, run `pnpm functions:shared`.
import { z } from 'zod';

/**
 * Body of the delete-account Edge Function. The account is always the caller's own (from the
 * JWT); the body only states the intent, so a stray empty request deletes nothing.
 */
export const deleteAccountRequestSchema = z.object({ confirm: z.literal(true) }).strict();

export type DeleteAccountRequest = z.infer<typeof deleteAccountRequestSchema>;

export interface DeleteAccountResponse {
  deleted: true;
}

/**
 * True when what the person typed is the confirmation word of their language, ignoring case
 * and surrounding spaces.
 */
export function matchesConfirmWord(input: string, word: string): boolean {
  const expected = word.trim().toLocaleUpperCase();
  return expected.length > 0 && input.trim().toLocaleUpperCase() === expected;
}
