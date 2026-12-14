// media-remove: deletes photos for every storage destination, so the rules live in one place.
// Rows are read as the caller (RLS: members of the photo's couple only), then:
// - Supabase: both files, then the row;
// - Drive, connected: the Drive file (already gone counts as deleted) and the thumbnail;
// - Drive, disconnected (or access just lost): only the thumbnail; the file stays in that
//   person's Drive.
// Files go before rows, so a failure leaves nothing counted but unreachable.
// Never log ids, keys, tokens or URLs.
import { mediaIdsRequestSchema } from '../_shared/drive-schemas.ts';
import { accessToken, deleteFile, DriveUnavailable } from '../_shared/drive.ts';
import { caller, preflight, readJson, reply } from '../_shared/http.ts';

const BUCKET = 'media';

interface Row {
  id: string;
  storage_provider: 'supabase' | 'gdrive';
  storage_key: string;
  thumb_key: string;
  drive_connection_id: string | null;
  drive_connections: { status: string } | null;
}

Deno.serve(async (request) => {
  const early = preflight(request);
  if (early) return early;

  const who = await caller(request);
  if (!who) return reply(401, { error: 'not_authenticated' });
  const { asUser, admin } = who;

  const parsed = mediaIdsRequestSchema.safeParse(await readJson(request));
  if (!parsed.success) return reply(400, { error: 'invalid_input' });

  const { data, error } = await asUser
    .from('media')
    .select(
      'id, storage_provider, storage_key, thumb_key, drive_connection_id, drive_connections ( status )',
    )
    .in('id', [...new Set(parsed.data.mediaIds)]);
  if (error) return reply(500, { error: 'generic' });
  const rows = (data ?? []) as unknown as Row[];

  try {
    const storageKeys: string[] = [];
    for (const row of rows) {
      storageKeys.push(row.thumb_key);
      if (row.storage_provider === 'supabase') {
        storageKeys.push(row.storage_key);
        continue;
      }
      if (row.drive_connections?.status !== 'connected' || row.storage_key === 'pending') continue;
      try {
        await deleteFile(await accessToken(admin, row.drive_connection_id!), row.storage_key);
      } catch (driveError) {
        // Access lost just now: the connection is disconnected, the file stays in that Drive.
        if (!(driveError instanceof DriveUnavailable)) throw driveError;
      }
    }
    if (storageKeys.length > 0) {
      const { error: filesError } = await admin.storage.from(BUCKET).remove(storageKeys);
      if (filesError) throw new Error('files_failed');
    }
    const removed = rows.map((row) => row.id);
    if (removed.length > 0) {
      const { error: rowsError } = await admin.from('media').delete().in('id', removed);
      if (rowsError) throw new Error('rows_failed');
    }
    return reply(200, { removed });
  } catch {
    return reply(500, { error: 'generic' });
  }
});
