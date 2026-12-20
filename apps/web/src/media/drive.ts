import { driveQuotaResponseSchema, type DriveSpaceEntry } from 'shared';

import { supabase } from '@/lib/supabase';

import { invoke } from './invoke';
import { StorageError } from './storage';

/** A connected Google Drive of the couple, as members see it (no tokens, no folder). */
export interface CoupleDrive {
  connectedBy: string;
}

/** The only place `drive-connect` may send the person. */
const GOOGLE_CONSENT = 'https://accounts.google.com/';

/**
 * The couple's connected Drives (at most one per member), oldest first. Undefined when they
 * could not be read; an empty list when none is connected.
 */
export async function fetchDrives(coupleId: string): Promise<CoupleDrive[] | undefined> {
  if (!supabase) return undefined;
  const { data, error } = await supabase
    .from('drive_connections')
    .select('connected_by')
    .eq('couple_id', coupleId)
    .eq('status', 'connected')
    .order('connected_at');
  if (error) return undefined;
  return (data ?? []).flatMap((row) =>
    row.connected_by ? [{ connectedBy: row.connected_by }] : [],
  );
}

/** Bytes the couple uses in Supabase Storage; undefined when it could not be read. */
export async function fetchUsage(coupleId: string): Promise<number | undefined> {
  if (!supabase) return undefined;
  const { data, error } = await supabase.rpc('media_usage', { target: coupleId });
  return error ? undefined : Number(data);
}

/**
 * Opens Google's consent page for the caller's own Drive. Call it from the tap itself:
 * the tab is opened before the function answers, because browsers block `window.open`
 * after an await. Without a tab, this page goes to Google. Throws StorageError.
 */
export async function startDriveConnection(): Promise<void> {
  const tab = window.open('', '_blank');
  try {
    const { url } = await invoke<{ url: string }>('drive-connect', { action: 'start' });
    if (typeof url !== 'string' || !url.startsWith(GOOGLE_CONSENT)) {
      throw new StorageError('generic');
    }
    if (!tab) {
      window.location.assign(url);
      return;
    }
    tab.opener = null;
    tab.location.href = url;
  } catch (error) {
    tab?.close();
    throw error;
  }
}

/** Disconnects the caller's own Drive; the partner's is never touched. Throws StorageError. */
export async function disconnectDrive(): Promise<void> {
  await invoke<{ disconnected: true }>('drive-connect', { action: 'disconnect' });
}

/**
 * The space of each connected Drive, read by the server with each connection's own access.
 * A Drive whose access is gone is left out (the server disconnects it); one that could not
 * be read has `failed`. Throws StorageError (`generic` for an answer of the wrong shape).
 */
export async function fetchDriveQuota(): Promise<DriveSpaceEntry[]> {
  const answer = driveQuotaResponseSchema.safeParse(
    await invoke<unknown>('drive-connect', { action: 'quota' }),
  );
  if (!answer.success) throw new StorageError('generic');
  return answer.data.drives;
}
