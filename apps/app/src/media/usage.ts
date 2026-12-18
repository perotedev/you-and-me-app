import { SUPABASE_STORAGE_QUOTA_BYTES } from 'shared';

import { supabase } from '@/lib/supabase';

import { fetchDrive } from './drive';

/** Bytes the couple uses in Supabase Storage; undefined when it could not be read. */
export async function fetchUsage(coupleId: string): Promise<number | undefined> {
  if (!supabase) return undefined;
  const { data, error } = await supabase.rpc('media_usage', { target: coupleId });
  return error ? undefined : Number(data);
}

/**
 * Whether `bytes` more fit in the couple's storage: always true with a connected Drive
 * (Google enforces its own limit), else checked against the Supabase quota. Undefined when
 * it could not be read; the server still enforces the quota on every reservation.
 */
export async function hasRoomFor(coupleId: string, bytes: number): Promise<boolean | undefined> {
  const drive = await fetchDrive(coupleId);
  if (drive === undefined) return undefined;
  if (drive !== null) return true;
  const used = await fetchUsage(coupleId);
  if (used === undefined) return undefined;
  return used + bytes <= SUPABASE_STORAGE_QUOTA_BYTES;
}
