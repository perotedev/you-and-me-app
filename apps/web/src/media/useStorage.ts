import { useCallback, useEffect, useState } from 'react';

import { type CoupleDrive, fetchDrive, fetchDriveQuota, fetchUsage } from './drive';
import { StorageError } from './storage';

/** The connected Drive's space in bytes; `limit` null when the account has no limit. */
export interface DriveSpace {
  limit: number | null;
  usage: number;
}

export interface StorageState {
  /** Undefined while loading; null when no Drive is connected. */
  drive: CoupleDrive | null | undefined;
  /** Bytes used in the app's storage; undefined while loading. */
  usage: number | undefined;
  /** Undefined while loading; null when there is no Drive or its space cannot be read. */
  driveSpace: DriveSpace | null | undefined;
}

/** The Drive's space, or null when it cannot be read; a revoked access reads the status again. */
async function readDriveSpace(): Promise<{ space: DriveSpace | null; revoked: boolean }> {
  try {
    const answer = await fetchDriveQuota();
    return {
      space: answer.connected ? { limit: answer.limit, usage: answer.usage } : null,
      revoked: false,
    };
  } catch (error) {
    return {
      space: null,
      revoked: error instanceof StorageError && error.code === 'drive_unavailable',
    };
  }
}

/**
 * Where the couple's photos go, the space they use and the Drive's space. Read on open, on
 * `refresh()` (after connecting or disconnecting) and when the tab comes back to the front,
 * which is how a connection finished on Google's page shows up. A failed status or usage
 * read keeps the last value; the Drive's space is asked for only when a Drive is connected,
 * and is null (no bar) when it cannot be read.
 */
export function useStorage(coupleId: string | undefined) {
  const [state, setState] = useState<StorageState>({
    drive: undefined,
    usage: undefined,
    driveSpace: undefined,
  });

  const refresh = useCallback(async () => {
    if (!coupleId) return;
    const [drive, usage] = await Promise.all([fetchDrive(coupleId), fetchUsage(coupleId)]);
    setState((current) => ({
      drive: drive === undefined ? current.drive : drive,
      usage: usage === undefined ? current.usage : usage,
      // No Drive, no space; a newly connected Drive shows the placeholder until its space
      // arrives; otherwise the last value stays while it is read again.
      driveSpace: drive === null ? null : drive && !current.drive ? undefined : current.driveSpace,
    }));
    if (!drive) return;
    const { space, revoked } = await readDriveSpace();
    if (revoked) {
      // The server has just disconnected it: the destination changed.
      const after = await fetchDrive(coupleId);
      setState((current) => ({
        ...current,
        drive: after === undefined ? current.drive : after,
        driveSpace: null,
      }));
      return;
    }
    setState((current) => ({ ...current, driveSpace: space }));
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
