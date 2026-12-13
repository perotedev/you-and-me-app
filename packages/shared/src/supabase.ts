import {
  createClient,
  type SupabaseClient,
  type SupabaseClientOptions,
} from '@supabase/supabase-js';

import type { Database } from './database.types';

export type TypedSupabaseClient = SupabaseClient<Database>;

/**
 * Creates a Supabase client typed with the generated database schema.
 * Auth options (such as the session storage adapter) are injected by the caller.
 */
export function createSupabaseClient(
  url: string,
  anonKey: string,
  options?: SupabaseClientOptions<'public'>,
): TypedSupabaseClient {
  return createClient<Database>(url, anonKey, options);
}
