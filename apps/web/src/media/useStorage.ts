import { useCallback, useEffect, useState } from 'react';

import { type CoupleDrive, fetchDriveQuota, fetchDrives, fetchUsage } from './drive';

/** A Drive's space in bytes; `limit` null when the account has no limit. */
export interface DriveSpace {
  limit: number | null;
  usage: number;
}

/** Space per member who connected a Drive; null when it could not be read. */
export type DriveSpaces = Record<string, DriveSpace | null>;

export interface StorageState {
  /** The couple's connected Drives; undefined while loading. */
  drives: CoupleDrive[] | undefined;
  /** Bytes used in the app's storage; undefined while loading. */
  usage: number | undefined;
  /** Undefined while loading; a Drive missing from it or null has no bar. */
  spaces: DriveSpaces | undefined;
}

/** The space of each Drive the server answered for, or null when the call failed. */
async function readSpaces(): Promise<DriveSpaces | null> {
  try {
    const entries = await fetchDriveQuota();
    return Object.fromEntries(
      entries.map((entry) => [
        entry.connectedBy,
        'failed' in entry ? null : { limit: entry.limit, usage: entry.usage },
      ]),
    );
  } catch {
    return null;
  }
}

/** True when `next` holds a Drive that `current` did not. */
function hasNewDrive(current: CoupleDrive[] | undefined, next: CoupleDrive[]): boolean {
  return next.some((drive) => !current?.some((known) => known.connectedBy === drive.connectedBy));
}

/**
 * The spaces to show while they are read again after the Drives were read: none without a
 * Drive, placeholders for a newly connected one, otherwise the last values.
 */
export function spacesWhileReading(
  current: StorageState,
  drives: CoupleDrive[] | undefined,
): DriveSpaces | undefined {
  if (drives === undefined) return current.spaces;
  if (drives.length === 0) return {};
  return hasNewDrive(current.drives, drives) ? undefined : current.spaces;
}

/**
 * Reads the space of the connected `drives`. No bars when the call fails. A Drive the server
 * left out had its access revoked and is now disconnected, so the Drives are read again
 * (undefined when that read fails).
 */
export async function readDriveSpaces(
  coupleId: string,
  drives: CoupleDrive[],
): Promise<{ drives: CoupleDrive[] | undefined; spaces: DriveSpaces }> {
  const spaces = await readSpaces();
  if (!spaces) return { drives, spaces: {} };
  const revoked = drives.some((drive) => !(drive.connectedBy in spaces));
  return { drives: revoked ? await fetchDrives(coupleId) : drives, spaces };
}

/**
 * Where each member's photos go, the space they use in the app and each Drive's space. Read
 * on open, on `refresh()` (after connecting or disconnecting) and when the tab comes back to
 * the front, which is how a connection finished on Google's page shows up. A failed Drive or
 * usage read keeps the last value; the Drives' space is asked for only when a Drive is
 * connected.
 */
export function useStorage(coupleId: string | undefined) {
  const [state, setState] = useState<StorageState>({
    drives: undefined,
    usage: undefined,
    spaces: undefined,
  });

  const refresh = useCallback(async () => {
    if (!coupleId) return;
    const [drives, usage] = await Promise.all([fetchDrives(coupleId), fetchUsage(coupleId)]);
    setState((current) => ({
      drives: drives ?? current.drives,
      usage: usage ?? current.usage,
      spaces: spacesWhileReading(current, drives),
    }));
    if (!drives?.length) return;
    const read = await readDriveSpaces(coupleId, drives);
    setState((current) => ({
      ...current,
      drives: read.drives ?? current.drives,
      spaces: read.spaces,
    }));
  }, [coupleId]);

  useEffect(() => {
    const load = () => void refresh();
    load();
    const onFront = () => {
      if (document.visibilityState === 'visible') load();
    };
    document.addEventListener('visibilitychange', onFront);
    window.addEventListener('focus', onFront);
    return () => {
      document.removeEventListener('visibilitychange', onFront);
      window.removeEventListener('focus', onFront);
    };
  }, [refresh]);

  return { ...state, refresh };
}
