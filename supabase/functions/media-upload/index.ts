// media-upload: reserves quota for the photos of a moment or a milestone and returns upload
// permissions.
// The bytes go from the device straight to Storage, or, when the couple has a connected Google
// Drive, the full photo goes to a Drive resumable session and only the thumbnail to Storage.
// Never log tokens, signed URLs or session URLs.
import {
  MAX_PHOTOS_PER_UPLOAD,
  mediaUploadRequestSchema,
  SUPABASE_STORAGE_QUOTA_BYTES,
  type MediaUploadResponse,
} from '../_shared/media-schemas.ts';
import { accessToken, createUploadSession, DriveUnavailable } from '../_shared/drive.ts';
import { caller, preflight, readJson, reply } from '../_shared/http.ts';

const BUCKET = 'media';
/** Pending uploads older than this are abandoned: their rows and files are removed. */
const PENDING_TTL_MS = 60 * 60 * 1000;

interface Reserved {
  media_id: string;
  storage_key: string;
  thumb_key: string;
  storage_provider: 'supabase' | 'gdrive';
  drive_connection_id: string | null;
  folder_id: string | null;
}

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
  const momentId = 'momentId' in parsed.data ? parsed.data.momentId : null;
  const milestoneId = 'milestoneId' in parsed.data ? parsed.data.milestoneId : null;
  const sizes = parsed.data.files.map((file) => file.byteSize);

  // Through RLS: only members of the target's couple see it.
  const { data: target } = await asUser
    .from(momentId ? 'moments' : 'milestones')
    .select('couple_id')
    .eq('id', momentId ?? milestoneId ?? '')
    .maybeSingle();
  if (!target) return reply(403, { error: 'not_member' });
  const coupleId = target.couple_id as string;

  // Abandoned uploads of this couple stop holding quota. A Drive photo still pending has no
  // file of ours to remove: an unfinished resumable session expires on Google's side.
  const cutoff = new Date(Date.now() - PENDING_TTL_MS).toISOString();
  const { data: stale } = await admin
    .from('media')
    .select('id, storage_key, thumb_key, storage_provider')
    .eq('couple_id', coupleId)
    .eq('status', 'pending')
    .lt('created_at', cutoff);
  if (stale && stale.length > 0) {
    await admin.storage
      .from(BUCKET)
      .remove(
        stale.flatMap((row) =>
          row.storage_provider === 'supabase'
            ? [row.storage_key as string, row.thumb_key as string]
            : [row.thumb_key as string],
        ),
      );
    await admin
      .from('media')
      .delete()
      .in(
        'id',
        stale.map((row) => row.id as string),
      );
  }

  const reserve = () =>
    admin.rpc('reserve_media', {
      target_moment: momentId,
      target_milestone: milestoneId,
      uploader: user.id,
      files: parsed.data.files,
      quota: SUPABASE_STORAGE_QUOTA_BYTES,
    });

  /** One upload permission per reserved row, in order. Throws when any cannot be made. */
  async function sessions(rows: Reserved[]): Promise<MediaUploadResponse['uploads']> {
    const storage = admin.storage.from(BUCKET);
    const origin = request.headers.get('Origin');
    const result: MediaUploadResponse['uploads'] = [];
    for (const [index, row] of rows.entries()) {
      const thumbUpload = await storage.createSignedUploadUrl(row.thumb_key);
      if (thumbUpload.error) throw new Error('signed_url_failed');
      const thumb = { path: thumbUpload.data.path, token: thumbUpload.data.token };
      if (row.storage_provider === 'gdrive' && row.drive_connection_id && row.folder_id) {
        const token = await accessToken(admin, row.drive_connection_id);
        const url = await createUploadSession(
          token,
          row.folder_id,
          row.media_id,
          sizes[index]!,
          origin,
        );
        result.push({ mediaId: row.media_id, photo: { kind: 'gdrive', url }, thumb });
      } else {
        const photo = await storage.createSignedUploadUrl(row.storage_key);
        if (photo.error) throw new Error('signed_url_failed');
        result.push({
          mediaId: row.media_id,
          photo: { kind: 'supabase', path: photo.data.path, token: photo.data.token },
          thumb,
        });
      }
    }
    return result;
  }

  // A Drive whose access is gone becomes disconnected inside accessToken(), so one more
  // reservation puts the photos in Supabase instead.
  for (let attempt = 0; attempt < 2; attempt++) {
    const { data: reserved, error: reserveError } = await reserve();
    if (reserveError) {
      if (reserveError.message === 'quota_exceeded') return reply(409, { error: 'quota_exceeded' });
      if (reserveError.message === 'not_member') return reply(403, { error: 'not_member' });
      console.error('media-upload: reserve failed', reserveError.code);
      return reply(500, { error: 'generic' });
    }
    const rows = reserved as Reserved[];
    try {
      const uploads = await sessions(rows);
      return reply(200, { uploads } satisfies MediaUploadResponse);
    } catch (error) {
      // Give the reserved space back rather than leave rows nobody can upload to.
      await admin
        .from('media')
        .delete()
        .in(
          'id',
          rows.map((r) => r.media_id),
        );
      if (!(error instanceof DriveUnavailable)) break;
    }
  }
  console.error('media-upload: upload permission failed');
  return reply(500, { error: 'generic' });
});
