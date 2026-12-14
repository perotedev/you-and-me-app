// media-view-links: short-lived links to full-size Drive photos for the app to show.
// Rows are read as the caller (RLS: members of the photo's couple only). Each link points to
// media-file, signed with MEDIA_LINK_SECRET over the media id and expiry. Photos whose Drive is
// disconnected come back as unavailable. Never log links or ids.
import {
  MEDIA_LINK_TTL_SECONDS,
  mediaIdsRequestSchema,
  signMediaLink,
  type MediaViewLink,
} from '../_shared/drive-schemas.ts';
import { publicFunctionsUrl } from '../_shared/drive.ts';
import { caller, preflight, readJson, reply } from '../_shared/http.ts';

Deno.serve(async (request) => {
  const early = preflight(request);
  if (early) return early;

  const who = await caller(request);
  if (!who) return reply(401, { error: 'not_authenticated' });
  const { asUser } = who;

  const parsed = mediaIdsRequestSchema.safeParse(await readJson(request));
  if (!parsed.success) return reply(400, { error: 'invalid_input' });
  const secret = Deno.env.get('MEDIA_LINK_SECRET');
  if (!secret || secret.length < 32) return reply(500, { error: 'not_configured' });

  const { data: rows, error } = await asUser
    .from('media')
    .select('id, drive_connections ( status )')
    .in('id', [...new Set(parsed.data.mediaIds)])
    .eq('storage_provider', 'gdrive')
    .eq('status', 'ready');
  if (error) return reply(500, { error: 'generic' });

  const exp = Math.floor(Date.now() / 1000) + MEDIA_LINK_TTL_SECONDS;
  const base = `${publicFunctionsUrl()}/media-file`;
  const links: MediaViewLink[] = [];
  for (const row of rows ?? []) {
    const connection = row.drive_connections as unknown as { status: string } | null;
    if (connection?.status !== 'connected') {
      links.push({ mediaId: row.id as string, unavailable: true });
      continue;
    }
    const signature = await signMediaLink(row.id as string, exp, secret);
    const query = new URLSearchParams({ m: row.id as string, e: String(exp), s: signature });
    links.push({ mediaId: row.id as string, url: `${base}?${query.toString()}` });
  }
  return reply(200, { links });
});
