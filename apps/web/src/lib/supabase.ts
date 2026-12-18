import { createSupabaseClient, type TypedSupabaseClient } from 'shared';

import { env } from './env';

/** The Supabase client, or null when the build has no configuration. */
export const supabase: TypedSupabaseClient | null = env.success
  ? createSupabaseClient(env.data.VITE_SUPABASE_URL, env.data.VITE_SUPABASE_ANON_KEY, {
      auth: { flowType: 'pkce', persistSession: true, detectSessionInUrl: true },
    })
  : null;
