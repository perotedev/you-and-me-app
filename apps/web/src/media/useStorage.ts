import { useCallback, useEffect, useState } from 'react';

import { type CoupleDrive, fetchDrive, fetchUsage } from './drive';

export interface StorageState {
  /** Undefined while loading; null when no Drive is connected. */
  drive: CoupleDrive | null | undefined;
  /** Bytes used in the app's storage; undefined while loading. */
  usage: number | undefined;
}

/**
 * Where the couple's photos go and the space they use. Read on open, on `refresh()` (after
 * connecting or disconnecting) and when the tab comes back to the front, which is how a
 * connection finished on Google's page shows up. A failed read keeps the last value.
 */
export function useStorage(coupleId: string | undefined) {
  const [state, setState] = useState<StorageState>({ drive: undefined, usage: undefined });

  const refresh = useCallback(async () => {
    if (!coupleId) return;
    const [drive, usage] = await Promise.all([fetchDrive(coupleId), fetchUsage(coupleId)]);
    setState((current) => ({
      drive: drive === undefined ? current.drive : drive,
      usage: usage === undefined ? current.usage : usage,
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
