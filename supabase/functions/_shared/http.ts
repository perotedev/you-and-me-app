// Shared by the media functions: CORS, JSON replies and the caller's identity.
// Never log tokens, signed URLs or photo content.
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';

export const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export function reply(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

/** Answers preflight and non-POST requests; null means "go on". */
export function preflight(request: Request): Response | null {
  if (request.method === 'OPTIONS')
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  if (request.method !== 'POST') return reply(405, { error: 'method_not_allowed' });
  return null;
}

/**
 * The caller, from their JWT, with a client acting as them (RLS applies) and one with the
 * service role for what clients may not do. Null when the token is missing or invalid.
 */
export async function caller(
  request: Request,
): Promise<{ user: User; asUser: SupabaseClient; admin: SupabaseClient } | null> {
  const authorization = request.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) return null;
  const url = Deno.env.get('SUPABASE_URL')!;
  const options = { auth: { persistSession: false, autoRefreshToken: false } };
  const asUser = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
    ...options,
    global: { headers: { Authorization: authorization } },
  });
  const { data, error } = await asUser.auth.getUser(authorization.slice('Bearer '.length));
  if (error || !data.user) return null;
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, options);
  return { user: data.user, asUser, admin };
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}
