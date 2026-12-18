import { useEffect, useRef, useState } from 'react';

import { supabase } from '@/lib/supabase';

/** Most results listed; the server returns one more so the app knows there are more. */
export const SEARCH_RESULT_LIMIT = 100;
/** Wait after the last keystroke before searching. */
const DEBOUNCE_MS = 300;

export type EntryType = 'moment' | 'milestone';

/** Filters set on the Story tab; null means "not set". */
export interface StoryFilters {
  from: string | null;
  to: string | null;
  chapterId: string | null;
  type: EntryType | null;
  withPhotos: boolean;
}

export const NO_FILTERS: StoryFilters = {
  from: null,
  to: null,
  chapterId: null,
  type: null,
  withPhotos: false,
};

/** How many filters are set (the period counts once). */
export function activeFilterCount(filters: StoryFilters): number {
  return (
    (filters.from || filters.to ? 1 : 0) +
    (filters.chapterId ? 1 : 0) +
    (filters.type ? 1 : 0) +
    (filters.withPhotos ? 1 : 0)
  );
}

/** One result: which entry, in the order the server ranked it. */
export interface SearchHit {
  kind: EntryType;
  id: string;
}

export interface SearchParams {
  query: string;
  /** Listed milestone kinds whose translated name matches the query. */
  milestoneKinds: string[];
  filters: StoryFilters;
  /** The chosen chapter as dates: its start and its last day (null while it is current). */
  chapterRange: { from: string; to: string | null } | null;
}

/** Runs `search_story` as the member (RLS applies); null when the request failed. */
export async function searchStory(
  coupleId: string,
  params: SearchParams,
): Promise<SearchHit[] | null> {
  if (!supabase) return null;
  const { filters, chapterRange } = params;
  const query = params.query.trim();
  const { data, error } = await supabase.rpc('search_story', {
    target_couple: coupleId,
    ...(query ? { query } : {}),
    milestone_kinds: params.milestoneKinds,
    ...(filters.from ? { from_on: filters.from } : {}),
    ...(filters.to ? { to_on: filters.to } : {}),
    ...(chapterRange ? { chapter_from: chapterRange.from } : {}),
    ...(chapterRange?.to ? { chapter_to: chapterRange.to } : {}),
    ...(filters.type ? { entry_type: filters.type } : {}),
    with_photos: filters.withPhotos,
  });
  if (error) return null;
  return data.map((row) => ({
    kind: row.kind === 'milestone' ? 'milestone' : 'moment',
    id: row.id,
  }));
}

export interface StorySearch {
  /** idle: nothing to search, the timeline shows. */
  status: 'idle' | 'loading' | 'ready' | 'error';
  hits: SearchHit[];
  /** True when there were more than `SEARCH_RESULT_LIMIT` results. */
  more: boolean;
}

const IDLE: StorySearch = { status: 'idle', hits: [], more: false };

/** The last answer and the request it answers. */
interface Answer {
  key: string;
  hits: SearchHit[] | null;
}

/**
 * Searches shortly after the text or the filters stop changing. A response that arrives
 * after a newer search started is ignored; until the current request is answered, the
 * status is loading.
 */
export function useStorySearch(coupleId: string | null, params: SearchParams): StorySearch {
  const [answer, setAnswer] = useState<Answer | null>(null);
  const latest = useRef('');
  const active =
    coupleId !== null && (params.query.trim() !== '' || activeFilterCount(params.filters) > 0);
  // One stable key for the effect: the inputs that change the request.
  const key = `${coupleId ?? ''}|${JSON.stringify(params)}`;

  useEffect(() => {
    latest.current = key;
    if (!active || !coupleId) return;
    const timer = setTimeout(() => {
      void searchStory(coupleId, params).then((hits) => {
        if (latest.current === key) setAnswer({ key, hits });
      });
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
    // `key` covers every field of `params`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, coupleId, key]);

  if (!active) return IDLE;
  const hits = answer?.hits ?? [];
  const shown = {
    hits: hits.slice(0, SEARCH_RESULT_LIMIT),
    more: hits.length > SEARCH_RESULT_LIMIT,
  };
  // While the newer request runs, the previous results stay on screen.
  if (answer?.key !== key) return { status: 'loading', ...shown };
  if (!answer.hits) return { status: 'error', hits: [], more: false };
  return { status: 'ready', ...shown };
}
