import { driveQuotaResponseSchema, type DriveQuotaResponse } from 'shared';

import { supabase } from '@/lib/supabase';

import { invoke } from './invoke';
import { StorageError } from './storage';

/** The couple's connected Google Drive, as members see it (no tokens, no folder). */
export interface CoupleDrive {
  connectedBy: string | null;
}

/** The only place `drive-connect` may send the person. */
const GOOGLE_CONSENT = 'https://accounts.google.com/';

/** Undefined when it could not be read; null when no Drive is connected. */
export async function fetchDrive(coupleId: string): Promise<CoupleDrive | null | undefined> {
  if (!supabase) return undefined;
  const { data, error } = await supabase
    .from('drive_connections')
    .select('connected_by')
    .eq('couple_id', coupleId)
    .eq('status', 'connected')
    .maybeSingle();
  if (error) return undefined;
  return data ? { connectedBy: data.connected_by } : null;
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

/** Disconnects the Drive the caller connected. Throws StorageError. */
export async function disconnectDrive(): Promise<void> {
  await invoke<{ disconnected: true }>('drive-connect', { action: 'disconnect' });
}

/**
 * The connected Drive's space, read by the server with the connection's own access. Throws
 * StorageError: `drive_unavailable` when the access is gone (the connection is now
 * disconnected), `generic` for anything else or an answer of the wrong shape.
 */
export async function fetchDriveQuota(): Promise<DriveQuotaResponse> {
  const answer = driveQuotaResponseSchema.safeParse(
    await invoke<unknown>('drive-connect', { action: 'quota' }),
  );
  if (!answer.success) throw new StorageError('generic');
  return answer.data;
}
