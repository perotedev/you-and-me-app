// media-upload: reserves quota for a moment's photos and returns signed upload permissions.
// The bytes go from the device straight to Storage. Never log tokens or signed URLs.
import {
  MAX_PHOTOS_PER_UPLOAD,
  mediaUploadRequestSchema,
  SUPABASE_STORAGE_QUOTA_BYTES,
  type MediaUploadResponse,
} from '../_shared/media-schemas.ts';
import { caller, preflight, readJson, reply } from '../_shared/http.ts';

const BUCKET = 'media';
/** Pending uploads older than this are abandoned: their rows and files are removed. */
const PENDING_TTL_MS = 60 * 60 * 1000;

Deno.serve(async (request) => {
  const early = preflight(request);
  if (early) return early;

  const who = await caller(request);
  if (!who) return reply(401, { error: 'not_authenticated' });
  const { user, asUser, admin } = who;

  const body = await readJson(request);
  const files = (body as { files?: unknown } | undefined)?.files;
  if (Array.isArray(files) && files.length > MAX_PHOTOS_PER_UPLOAD) {
    return reply(400, { error: 'too_many_files' });
  }
  const parsed = mediaUploadRequestSchema.safeParse(body);
  if (!parsed.success) return reply(400, { error: 'invalid_input' });
  const { momentId } = parsed.data;

  // Through RLS: only members of the moment's couple see it.
  const { data: moment } = await asUser
    .from('moments')
    .select('couple_id')
    .eq('id', momentId)
    .maybeSingle();
  if (!moment) return reply(403, { error: 'not_member' });
  const coupleId = moment.couple_id as string;

  // Abandoned uploads of this couple stop holding quota.
  const cutoff = new Date(Date.now() - PENDING_TTL_MS).toISOString();
  const { data: stale } = await admin
    .from('media')
    .select('id, storage_key, thumb_key')
    .eq('couple_id', coupleId)
    .eq('status', 'pending')
    .lt('created_at', cutoff);
  if (stale && stale.length > 0) {
    await admin.storage
      .from(BUCKET)
      .remove(stale.flatMap((row) => [row.storage_key as string, row.thumb_key as string]));
    await admin
      .from('media')
      .delete()
      .in(
        'id',
        stale.map((row) => row.id as string),
      );
  }

  const { data: reserved, error: reserveError } = await admin.rpc('reserve_media', {
    target_moment: momentId,
    uploader: user.id,
    files: parsed.data.files,
    quota: SUPABASE_STORAGE_QUOTA_BYTES,
  });
  if (reserveError) {
    if (reserveError.message === 'quota_exceeded') return reply(409, { error: 'quota_exceeded' });
    if (reserveError.message === 'not_member') return reply(403, { error: 'not_member' });
    console.error('media-upload: reserve failed', reserveError.code);
    return reply(500, { error: 'generic' });
  }
  const rows = reserved as { media_id: string; storage_key: string; thumb_key: string }[];

  const storage = admin.storage.from(BUCKET);
  const uploads: MediaUploadResponse['uploads'] = [];
  for (const row of rows) {
    const [photo, thumb] = await Promise.all([
      storage.createSignedUploadUrl(row.storage_key),
      storage.createSignedUploadUrl(row.thumb_key),
    ]);
    if (photo.error || thumb.error) {
      // Give the reserved space back rather than leave rows nobody can upload to.
      await admin
        .from('media')
        .delete()
        .in(
          'id',
          rows.map((r) => r.media_id),
        );
      console.error('media-upload: signed upload URL failed');
      return reply(500, { error: 'generic' });
    }
    uploads.push({
      mediaId: row.media_id,
      photo: { path: photo.data.path, token: photo.data.token },
      thumb: { path: thumb.data.path, token: thumb.data.token },
    });
  }

  return reply(200, { uploads } satisfies MediaUploadResponse);
});
