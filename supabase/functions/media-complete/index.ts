// media-complete: checks the uploaded files of pending photos and marks them ready.
// A photo whose files are missing, differ from what was reserved or are not JPEGs is removed.
// A Drive photo is found by its appProperties in the couple's folder: the device never names
// the Drive file, so only Google is trusted. Never log tokens, file ids or URLs.
import type { SupabaseClient } from '@supabase/supabase-js';

import {
  hasJpegSignature,
  JPEG_SIGNATURE,
  mediaCompleteRequestSchema,
  type MediaCompleteResponse,
} from '../_shared/media-schemas.ts';
import { accessToken, deleteFile, findPhotoFile, readHead } from '../_shared/drive.ts';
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

/** Best effort: the file is in the couple's own Drive either way. */
async function deleteDriveFile(admin: Admin, connectionId: string, fileId: string): Promise<void> {
  try {
    await deleteFile(await accessToken(admin, connectionId), fileId);
  } catch {
    // Nothing more to do here.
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
  storage_provider: 'supabase' | 'gdrive';
  drive_connection_id: string | null;
}

type Admin = SupabaseClient;

/**
 * Checks a Drive photo: exactly one file for it in the connection's folder (while connected),
 * of the reserved size, starting as a JPEG. Returns its file id, or null; a file that does not
 * match is deleted.
 */
async function checkDrivePhoto(admin: Admin, row: MediaRow): Promise<string | null> {
  try {
    const { data: connection } = await admin
      .from('drive_connections')
      .select('folder_id, status')
      .eq('id', row.drive_connection_id!)
      .maybeSingle();
    if (!connection || connection.status !== 'connected') return null;
    const token = await accessToken(admin, row.drive_connection_id!);
    const file = await findPhotoFile(token, connection.folder_id as string, row.id);
    if (!file) return null;
    if (
      file.size === row.byte_size &&
      hasJpegSignature(await readHead(token, file.id, JPEG_SIGNATURE.length))
    ) {
      return file.id;
    }
    await deleteFile(token, file.id);
    return null;
  } catch {
    return null;
  }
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
      .select(
        'id, couple_id, storage_key, thumb_key, byte_size, thumb_byte_size, status, storage_provider, drive_connection_id',
      )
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
    const drive = row.storage_provider === 'gdrive';
    const thumbOk =
      sizeOf(row.thumb_key) === row.thumb_byte_size && (await startsAsJpeg(row.thumb_key));
    let fileId: string | null = null;
    let matches = false;
    if (drive) {
      fileId = thumbOk ? await checkDrivePhoto(admin, row) : null;
      matches = fileId !== null;
    } else {
      matches =
        thumbOk &&
        sizeOf(row.storage_key) === row.byte_size &&
        (await startsAsJpeg(row.storage_key));
    }

    if (matches) {
      const { error } = await admin
        .from('media')
        .update(drive ? { status: 'ready', storage_key: fileId } : { status: 'ready' })
        .eq('id', id)
        .eq('status', 'pending');
      if (!error) {
        result.ready.push(id);
        continue;
      }
    }
    // Different bytes than reserved, not a JPEG (or a failed update): remove everything for this photo.
    if (drive) {
      if (fileId) await deleteDriveFile(admin, row.drive_connection_id!, fileId);
      await storage.remove([row.thumb_key]);
    } else {
      await storage.remove([row.storage_key, row.thumb_key]);
    }
    await admin.from('media').delete().eq('id', id);
    result.failed.push(id);
  }

  return reply(200, result satisfies MediaCompleteResponse);
});
