// media-complete: checks the uploaded files of pending photos and marks them ready.
// A photo whose files are missing, differ from what was reserved or are not JPEGs is removed.
import {
  hasJpegSignature,
  JPEG_SIGNATURE,
  mediaCompleteRequestSchema,
  type MediaCompleteResponse,
} from '../_shared/media-schemas.ts';
import { caller, preflight, readJson, reply } from '../_shared/http.ts';

const BUCKET = 'media';

/** Reads only the first bytes of a stored object (HTTP Range), with the service role. */
async function startsAsJpeg(key: string): Promise<boolean> {
  const url = `${Deno.env.get('SUPABASE_URL')}/storage/v1/object/authenticated/${BUCKET}/${key}`;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  try {
    const response = await fetch(url, {
      headers: {
        apikey: serviceKey,
        authorization: `Bearer ${serviceKey}`,
        range: `bytes=0-${JPEG_SIGNATURE.length - 1}`,
      },
    });
    if (!response.ok) {
      await response.body?.cancel();
      return false;
    }
    const head = new Uint8Array(await response.arrayBuffer()).subarray(0, JPEG_SIGNATURE.length);
    return hasJpegSignature(head);
  } catch {
    return false;
  }
}

interface MediaRow {
  id: string;
  couple_id: string;
  storage_key: string;
  thumb_key: string;
  byte_size: number;
  thumb_byte_size: number;
  status: string;
}

Deno.serve(async (request) => {
  const early = preflight(request);
  if (early) return early;

  const who = await caller(request);
  if (!who) return reply(401, { error: 'not_authenticated' });
  const { user, admin } = who;

  const parsed = mediaCompleteRequestSchema.safeParse(await readJson(request));
  if (!parsed.success) return reply(400, { error: 'invalid_input' });
  const ids = [...new Set(parsed.data.mediaIds)];

  const [{ data: memberships }, { data: rows, error: readError }] = await Promise.all([
    admin.from('couple_members').select('couple_id').eq('user_id', user.id),
    admin
      .from('media')
      .select('id, couple_id, storage_key, thumb_key, byte_size, thumb_byte_size, status')
      .in('id', ids),
  ]);
  if (readError) {
    console.error('media-complete: read failed', readError.code);
    return reply(500, { error: 'generic' });
  }
  const myCouples = new Set((memberships ?? []).map((m) => m.couple_id as string));

  const result: MediaCompleteResponse = { ready: [], failed: [] };
  const storage = admin.storage.from(BUCKET);

  for (const id of ids) {
    const row = (rows as MediaRow[] | null)?.find((r) => r.id === id);
    if (!row || !myCouples.has(row.couple_id)) {
      result.failed.push(id);
      continue;
    }
    if (row.status === 'ready') {
      result.ready.push(id);
      continue;
    }

    // Both files sit in the couple's folder and start with the photo's id.
    const { data: listed } = await storage.list(row.couple_id, { search: id, limit: 10 });
    const sizeOf = (key: string) => {
      const name = key.slice(key.indexOf('/') + 1);
      const object = listed?.find((o) => o.name === name);
      const metadata = object?.metadata as { size?: number; mimetype?: string } | undefined;
      return metadata?.mimetype === 'image/jpeg' ? metadata.size : undefined;
    };
    const matches =
      sizeOf(row.storage_key) === row.byte_size &&
      sizeOf(row.thumb_key) === row.thumb_byte_size &&
      (await startsAsJpeg(row.storage_key)) &&
      (await startsAsJpeg(row.thumb_key));

    if (matches) {
      const { error } = await admin
        .from('media')
        .update({ status: 'ready' })
        .eq('id', id)
        .eq('status', 'pending');
      if (!error) {
        result.ready.push(id);
        continue;
      }
    }
    // Different bytes than reserved, not a JPEG (or a failed update): remove everything for this photo.
    await storage.remove([row.storage_key, row.thumb_key]);
    await admin.from('media').delete().eq('id', id);
    result.failed.push(id);
  }

  return reply(200, result satisfies MediaCompleteResponse);
});
