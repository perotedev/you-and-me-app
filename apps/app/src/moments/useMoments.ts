import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useAuth } from '@/auth';

import { fetchMoments, type Moment } from './data';

interface MomentsState {
  status: 'loading' | 'ready' | 'error';
  moments: Moment[];
}

/** The couple's moments, reloaded whenever the screen gains focus. */
export function useMoments(): MomentsState & { reload: () => Promise<void> } {
  const { couple } = useAuth();
  const coupleId = couple?.id ?? null;
  const [state, setState] = useState<MomentsState>({ status: 'loading', moments: [] });

  const reload = useCallback(async () => {
    if (!coupleId) return;
    const moments = await fetchMoments(coupleId);
    setState((current) =>
      moments
        ? { status: 'ready', moments }
        : // Keep what is on screen after a network error.
          { ...current, status: current.status === 'ready' ? 'ready' : 'error' },
    );
  }, [coupleId]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { ...state, reload };
}
