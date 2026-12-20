// Google Drive for the couple's storage, used by the Drive and media functions with the service
// role. Refresh tokens come from Vault through service-only SQL functions; access tokens live
// only in this instance's memory. Never log tokens, session URLs, file ids or names.
import type { SupabaseClient } from '@supabase/supabase-js';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const REVOKE_URL = 'https://oauth2.googleapis.com/revoke';
const API = 'https://www.googleapis.com/drive/v3';
const UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';
export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
export const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const FOLDER_MIME = 'application/vnd.google-apps.folder';
export const FOLDER_NAME = 'You & Me';

/** The Drive cannot be used any more (access revoked, expired or never stored). */
export class DriveUnavailable extends Error {
  constructor() {
    super('drive_unavailable');
  }
}

export interface DriveConnection {
  id: string;
  couple_id: string;
  connected_by: string | null;
  google_account: string;
  folder_id: string;
  status: 'connected' | 'disconnected';
}

export function googleClient(): { id: string; secret: string } {
  const id = Deno.env.get('GOOGLE_CLIENT_ID');
  const secret = Deno.env.get('GOOGLE_CLIENT_SECRET');
  if (!id || !secret) throw new Error('google_not_configured');
  return { id, secret };
}

/**
 * The functions' address as browsers and Google reach it. Locally SUPABASE_URL is the
 * Docker-internal address, so FUNCTIONS_PUBLIC_URL (http://127.0.0.1:54321/functions/v1)
 * overrides it; in the cloud it is not needed.
 */
export function publicFunctionsUrl(): string {
  return Deno.env.get('FUNCTIONS_PUBLIC_URL') ?? `${Deno.env.get('SUPABASE_URL')}/functions/v1`;
}

/** Google's redirect target after a member allows (or denies) access. */
export function callbackUrl(): string {
  return `${publicFunctionsUrl()}/drive-oauth-callback`;
}

/** Exchanges an authorization code; returns the tokens or null when Google refuses it. */
export async function exchangeCode(
  code: string,
): Promise<{ accessToken: string; refreshToken: string } | null> {
  const { id, secret } = googleClient();
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: id,
      client_secret: secret,
      redirect_uri: callbackUrl(),
      grant_type: 'authorization_code',
    }),
  });
  if (!response.ok) {
    await response.body?.cancel();
    return null;
  }
  const data = (await response.json()) as { access_token?: string; refresh_token?: string };
  if (!data.access_token || !data.refresh_token) return null;
  return { accessToken: data.access_token, refreshToken: data.refresh_token };
}

/** Best effort: tells Google the token is no longer wanted. */
export async function revokeToken(token: string): Promise<void> {
  try {
    const response = await fetch(REVOKE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ token }),
    });
    await response.body?.cancel();
  } catch {
    // Revoking is a courtesy; the token is deleted on our side anyway.
  }
}

const accessTokens = new Map<string, { token: string; until: number }>();

/**
 * An access token for a connected Drive. When Google says the refresh token is no longer
 * valid, the connection is marked disconnected and DriveUnavailable is thrown.
 */
export async function accessToken(admin: SupabaseClient, connectionId: string): Promise<string> {
  const cached = accessTokens.get(connectionId);
  if (cached && cached.until > Date.now()) return cached.token;

  const { data: refreshToken, error } = await admin.rpc('drive_token', {
    connection_id: connectionId,
  });
  if (error) throw new Error('token_read_failed');
  if (typeof refreshToken !== 'string' || refreshToken.length === 0) {
    await admin.rpc('drive_disconnect', { connection_id: connectionId });
    throw new DriveUnavailable();
  }

  const { id, secret } = googleClient();
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: id,
      client_secret: secret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });
  const data = (await response.json().catch(() => ({}))) as {
    access_token?: string;
    expires_in?: number;
    error?: string;
  };
  if (!response.ok || !data.access_token) {
    if (data.error === 'invalid_grant') {
      await admin.rpc('drive_disconnect', { connection_id: connectionId });
      accessTokens.delete(connectionId);
      throw new DriveUnavailable();
    }
    throw new Error('token_refresh_failed');
  }
  // A minute of margin before Google's expiry.
  accessTokens.set(connectionId, {
    token: data.access_token,
    until: Date.now() + Math.max(0, (data.expires_in ?? 3600) - 60) * 1000,
  });
  return data.access_token;
}

/** Ends a connection: revokes (best effort) and deletes its token, marks it disconnected. */
export async function disconnect(admin: SupabaseClient, connectionId: string): Promise<void> {
  const { data: refreshToken } = await admin.rpc('drive_token', { connection_id: connectionId });
  if (typeof refreshToken === 'string' && refreshToken.length > 0) await revokeToken(refreshToken);
  accessTokens.delete(connectionId);
  const { error } = await admin.rpc('drive_disconnect', { connection_id: connectionId });
  if (error) throw new Error('disconnect_failed');
}

async function driveFetch(token: string, url: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  return await fetch(url, { ...init, headers });
}

/** The Google account behind a token, without its e-mail (Drive's permissionId). */
export async function googleAccount(token: string): Promise<string> {
  const response = await driveFetch(token, `${API}/about?fields=user(permissionId)`);
  if (!response.ok) throw new Error('about_failed');
  const data = (await response.json()) as { user?: { permissionId?: string } };
  if (!data.user?.permissionId) throw new Error('about_failed');
  return data.user.permissionId;
}

/** A byte count Google sends as a decimal string; null when absent or not a whole number. */
function byteCount(value: unknown): number | null {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
  const count = Number(value);
  return Number.isSafeInteger(count) ? count : null;
}

/**
 * The Google account's storage limit and usage, in bytes (`limit` null when unlimited).
 * `about` answers with the `drive.file` scope; only these two numbers are read.
 */
export async function driveQuota(token: string): Promise<{ limit: number | null; usage: number }> {
  const response = await driveFetch(token, `${API}/about?fields=storageQuota(limit,usage)`);
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error('about_failed');
  }
  const data = (await response.json()) as { storageQuota?: { limit?: unknown; usage?: unknown } };
  const usage = byteCount(data.storageQuota?.usage);
  if (usage === null) throw new Error('about_failed');
  return { limit: byteCount(data.storageQuota?.limit), usage };
}

/** True when the folder still exists and is not in the trash. */
export async function folderExists(token: string, folderId: string): Promise<boolean> {
  const response = await driveFetch(
    token,
    `${API}/files/${encodeURIComponent(folderId)}?fields=id,trashed`,
  );
  if (!response.ok) {
    await response.body?.cancel();
    return false;
  }
  const data = (await response.json()) as { trashed?: boolean };
  return data.trashed !== true;
}

export async function createFolder(token: string): Promise<string> {
  const response = await driveFetch(token, `${API}/files?fields=id`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: FOLDER_NAME, mimeType: FOLDER_MIME }),
  });
  if (!response.ok) throw new Error('folder_failed');
  const data = (await response.json()) as { id?: string };
  if (!data.id) throw new Error('folder_failed');
  return data.id;
}

/**
 * Opens a resumable upload session for one photo in the folder. The returned URL is a one-use
 * upload credential: the device PUTs the bytes to it. `origin` lets a browser upload (CORS).
 */
export async function createUploadSession(
  token: string,
  folderId: string,
  mediaId: string,
  byteSize: number,
  origin: string | null,
): Promise<string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=UTF-8',
    'X-Upload-Content-Type': 'image/jpeg',
    'X-Upload-Content-Length': String(byteSize),
  };
  if (origin) headers.Origin = origin;
  const response = await driveFetch(token, `${UPLOAD_API}/files?uploadType=resumable`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      name: `${mediaId}.jpg`,
      parents: [folderId],
      mimeType: 'image/jpeg',
      appProperties: { mediaId },
    }),
  });
  const location = response.headers.get('Location');
  await response.body?.cancel();
  if (!response.ok || !location) throw new Error(`session_failed_${response.status}`);
  return location;
}

/** The uploaded file of a photo, found by its appProperties (never trusted from a device). */
export async function findPhotoFile(
  token: string,
  folderId: string,
  mediaId: string,
): Promise<{ id: string; size: number } | null> {
  const query = [
    `'${folderId.replace(/'/g, "\\'")}' in parents`,
    `appProperties has { key='mediaId' and value='${mediaId}' }`,
    'trashed = false',
  ].join(' and ');
  const response = await driveFetch(
    token,
    `${API}/files?q=${encodeURIComponent(query)}&fields=files(id,size)&pageSize=2`,
  );
  if (!response.ok) throw new Error('find_failed');
  const data = (await response.json()) as { files?: { id: string; size?: string }[] };
  const file = data.files?.[0];
  if (!file || data.files!.length !== 1) return null;
  return { id: file.id, size: Number(file.size ?? 0) };
}

/** The first bytes of a file (HTTP Range). */
export async function readHead(token: string, fileId: string, length: number): Promise<Uint8Array> {
  const response = await driveFetch(token, `${API}/files/${encodeURIComponent(fileId)}?alt=media`, {
    headers: { Range: `bytes=0-${length - 1}` },
  });
  if (!response.ok) {
    await response.body?.cancel();
    return new Uint8Array();
  }
  return new Uint8Array(await response.arrayBuffer()).subarray(0, length);
}

/** The file's bytes as a stream, or null when Drive no longer has it. */
export async function download(token: string, fileId: string): Promise<Response | null> {
  const response = await driveFetch(token, `${API}/files/${encodeURIComponent(fileId)}?alt=media`);
  if (!response.ok) {
    await response.body?.cancel();
    return null;
  }
  return response;
}

/** Deletes a file; one already gone counts as deleted. */
export async function deleteFile(token: string, fileId: string): Promise<void> {
  const response = await driveFetch(token, `${API}/files/${encodeURIComponent(fileId)}`, {
    method: 'DELETE',
  });
  await response.body?.cancel();
  if (!response.ok && response.status !== 404) throw new Error('delete_failed');
}

const CONNECTION_COLUMNS = 'id, couple_id, connected_by, google_account, folder_id, status';

/** The member's own connected Drive in the couple, if any. */
export async function memberDrive(
  admin: SupabaseClient,
  coupleId: string,
  userId: string,
): Promise<DriveConnection | null> {
  const { data, error } = await admin
    .from('drive_connections')
    .select(CONNECTION_COLUMNS)
    .eq('couple_id', coupleId)
    .eq('connected_by', userId)
    .eq('status', 'connected')
    .maybeSingle();
  if (error) throw new Error('drive_read_failed');
  return (data as DriveConnection | null) ?? null;
}

/** Every connected Drive of the couple (at most one per member), oldest first. */
export async function coupleDrives(
  admin: SupabaseClient,
  coupleId: string,
): Promise<DriveConnection[]> {
  const { data, error } = await admin
    .from('drive_connections')
    .select(CONNECTION_COLUMNS)
    .eq('couple_id', coupleId)
    .eq('status', 'connected')
    .order('connected_at');
  if (error) throw new Error('drive_read_failed');
  return (data as DriveConnection[] | null) ?? [];
}

/** True when the folder has no files left (trashed ones do not count). */
async function folderIsEmpty(token: string, folderId: string): Promise<boolean> {
  const query = `'${folderId.replace(/'/g, "\\'")}' in parents and trashed = false`;
  const response = await driveFetch(
    token,
    `${API}/files?q=${encodeURIComponent(query)}&fields=files(id)&pageSize=1`,
  );
  if (!response.ok) {
    await response.body?.cancel();
    return false;
  }
  const data = (await response.json()) as { files?: unknown[] };
  return (data.files?.length ?? 1) === 0;
}

/**
 * Before a space is purged: deletes its photos from each connected Drive (best effort; a file
 * that cannot be deleted stays in that person's own Drive), removes the app folder when it is
 * empty, and ends every connection so no refresh token outlives the space.
 */
export async function clearCoupleDrives(
  admin: SupabaseClient,
  coupleId: string,
): Promise<{ deleted: number; failed: number }> {
  let deleted = 0;
  let failed = 0;
  const { data: connections } = await admin
    .from('drive_connections')
    .select('id, folder_id, status')
    .eq('couple_id', coupleId);
  for (const connection of connections ?? []) {
    if (connection.status === 'connected') {
      try {
        const token = await accessToken(admin, connection.id as string);
        const { data: files } = await admin
          .from('media')
          .select('storage_key')
          .eq('drive_connection_id', connection.id)
          .neq('storage_key', 'pending');
        for (const file of files ?? []) {
          try {
            await deleteFile(token, file.storage_key as string);
            deleted++;
          } catch {
            failed++;
          }
        }
        if (await folderIsEmpty(token, connection.folder_id as string)) {
          await deleteFile(token, connection.folder_id as string);
        }
      } catch {
        // Access is gone (or Google failed): the files stay in that person's Drive.
        failed++;
      }
    }
    try {
      await disconnect(admin, connection.id as string);
    } catch {
      failed++;
    }
  }
  return { deleted, failed };
}

/** Ends every Drive connection a person made (their account is being deleted). */
export async function disconnectPersonDrives(admin: SupabaseClient, userId: string): Promise<void> {
  const { data: connections, error } = await admin
    .from('drive_connections')
    .select('id')
    .eq('connected_by', userId)
    .eq('status', 'connected');
  if (error) throw new Error('read_failed');
  for (const connection of connections ?? []) await disconnect(admin, connection.id as string);
}
