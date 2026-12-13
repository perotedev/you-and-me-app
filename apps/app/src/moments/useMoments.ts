import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useAuth } from '@/auth';

import { fetchMoments, fetchUsage, type Moment } from './data';

interface MomentsState {
  status: 'loading' | 'ready' | 'error';
  moments: Moment[];
  usage: number | null;
}

/** The couple's moments and storage usage, reloaded whenever the screen gains focus. */
export function useMoments(): MomentsState & { reload: () => Promise<void> } {
  const { couple } = useAuth();
  const coupleId = couple?.id ?? null;
  const [state, setState] = useState<MomentsState>({ status: 'loading', moments: [], usage: null });

  const reload = useCallback(async () => {
    if (!coupleId) return;
    const [moments, usage] = await Promise.all([fetchMoments(coupleId), fetchUsage(coupleId)]);
    setState((current) =>
      moments
        ? { status: 'ready', moments, usage: usage ?? current.usage }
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
