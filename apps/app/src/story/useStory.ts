import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { buildStory, localToday, type Story } from 'shared';

import { useAuth } from '@/auth';

import { fetchStory, type Chapter, type Milestone } from './data';

interface StoryState {
  status: 'loading' | 'ready' | 'error';
  chapters: Chapter[];
  milestones: Milestone[];
}

export interface UseStory extends StoryState {
  story: Story<Chapter, Milestone>;
  reload: () => Promise<void>;
}

/**
 * The couple's chapters and milestones, reloaded whenever the screen using it gains focus
 * (so edits made on a form or by the partner show up when coming back).
 */
export function useStory(): UseStory {
  const { couple } = useAuth();
  const coupleId = couple?.id ?? null;
  const [state, setState] = useState<StoryState>({
    status: 'loading',
    chapters: [],
    milestones: [],
  });

  const reload = useCallback(async () => {
    if (!coupleId) return;
    const result = await fetchStory(coupleId);
    setState((current) =>
      result
        ? { status: 'ready', ...result }
        : // Keep what is on screen after a network error.
          { ...current, status: current.status === 'ready' ? 'ready' : 'error' },
    );
  }, [coupleId]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const story = useMemo(
    () => buildStory(state.chapters, state.milestones, localToday()),
    [state.chapters, state.milestones],
  );

  return { ...state, story, reload };
}
