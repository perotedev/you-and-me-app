// media-file: streams one full-size Drive photo for a signed link from media-view-links.
// No user JWT (an <img> cannot send one): the link's signature and expiry are the permission.
// Anything wrong answers 404 without saying why. Never log links, ids or tokens.
import { createClient } from '@supabase/supabase-js';

import { verifyMediaLink } from '../_shared/drive-schemas.ts';
import { accessToken, download } from '../_shared/drive.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
};

function notFound(): Response {
  return new Response(null, { status: 404, headers: { ...CORS, 'Cache-Control': 'no-store' } });
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (request.method !== 'GET') return new Response(null, { status: 405, headers: CORS });

  const params = new URL(request.url).searchParams;
  const mediaId = params.get('m') ?? '';
  const exp = Number(params.get('e'));
  const secret = Deno.env.get('MEDIA_LINK_SECRET');
  if (
    !secret ||
    secret.length < 32 ||
    !/^[0-9a-f-]{36}$/.test(mediaId) ||
    !(await verifyMediaLink(mediaId, exp, params.get('s') ?? '', secret))
  ) {
    return notFound();
  }

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { data: row } = await admin
    .from('media')
    .select('storage_key, drive_connection_id, drive_connections ( status )')
    .eq('id', mediaId)
    .eq('storage_provider', 'gdrive')
    .eq('status', 'ready')
    .maybeSingle();
  const connection = row?.drive_connections as unknown as { status: string } | null;
  if (!row || connection?.status !== 'connected') return notFound();

  try {
    const token = await accessToken(admin, row.drive_connection_id as string);
    const file = await download(token, row.storage_key as string);
    if (!file?.body) return notFound();
    const headers = new Headers({
      ...CORS,
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'private, max-age=3600',
    });
    const length = file.headers.get('Content-Length');
    if (length) headers.set('Content-Length', length);
    return new Response(file.body, { status: 200, headers });
  } catch {
    return notFound();
  }
});
