// purge-deleted-couples: permanently deletes spaces deleted more than 24 hours ago. Called
// hourly by pg_cron (see migration 20261214120000_couple_deletion_grace.sql), not by users.
//
// Exception to "Edge Functions verify the user's JWT": there is no user. The function is
// deployed with verify_jwt = false and accepts only the bearer token PURGE_SECRET. It takes
// no input. Never log names, file names, ids or URLs: only counts.
import { createClient } from '@supabase/supabase-js';

const BUCKET = 'media';
const PAGE = 100;

/** Constant-time comparison, so the secret cannot be guessed byte by byte. */
function sameSecret(given: string, expected: string): boolean {
  const a = new TextEncoder().encode(given);
  const b = new TextEncoder().encode(expected);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}

function reply(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (request) => {
  if (request.method !== 'POST') return reply(405, { error: 'method_not_allowed' });
  const expected = Deno.env.get('PURGE_SECRET');
  const authorization = request.headers.get('Authorization') ?? '';
  const given = authorization.startsWith('Bearer ') ? authorization.slice('Bearer '.length) : '';
  // Without a configured secret nothing is accepted.
  if (!expected || expected.length < 32 || !sameSecret(given, expected)) {
    await request.body?.cancel();
    return reply(401, { error: 'not_authenticated' });
  }
  await request.body?.cancel();

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  const { data: ids, error } = await admin.rpc('expired_deleted_couples');
  if (error) return reply(500, { error: 'list_failed' });

  let purged = 0;
  let failed = 0;
  let files = 0;
  for (const coupleId of (ids ?? []) as string[]) {
    try {
      // Remove the space's photo files first; its rows go only once the folder is empty, so
      // a failure leaves everything for the next run instead of orphaning files.
      for (;;) {
        const { data: page, error: listError } = await admin.storage
          .from(BUCKET)
          .list(coupleId, { limit: PAGE });
        if (listError) throw new Error('list');
        if (!page || page.length === 0) break;
        const { error: removeError } = await admin.storage
          .from(BUCKET)
          .remove(page.map((file) => `${coupleId}/${file.name}`));
        if (removeError) throw new Error('remove');
        files += page.length;
      }
      const { data: done, error: purgeError } = await admin.rpc('purge_couple', {
        couple_id: coupleId,
      });
      if (purgeError) throw new Error('purge');
      if (done) purged++;
    } catch {
      failed++;
    }
  }

  return reply(200, { purged, failed, files });
});
