import { useEffect, useState } from 'react';

import { fetchCoupleData, type CoupleData } from './story';

export type CoupleDataState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'ready'; data: CoupleData };

/** The couple's entries, loaded once per couple; `retry` loads them again after an error. */
export function useCoupleData(coupleId: string): CoupleDataState {
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<{ key: string; data: CoupleData | null } | null>(null);
  const key = `${coupleId}:${attempt}`;

  useEffect(() => {
    let active = true;
    fetchCoupleData(coupleId).then(
      (data) => active && setLoaded({ key, data }),
      () => active && setLoaded({ key, data: null }),
    );
    return () => {
      active = false;
    };
  }, [coupleId, key]);

  if (loaded?.key !== key) return { status: 'loading' };
  if (!loaded.data) return { status: 'error', retry: () => setAttempt((value) => value + 1) };
  return { status: 'ready', data: loaded.data };
}
