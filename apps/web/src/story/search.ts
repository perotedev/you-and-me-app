import { useEffect, useRef, useState } from 'react';

import { supabase } from '@/lib/supabase';

/** Most results listed; the server returns one more so the page knows there are more. */
export const SEARCH_RESULT_LIMIT = 100;
/** Wait after the last keystroke before searching. */
export const SEARCH_DEBOUNCE_MS = 300;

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

/** The arguments of `search_story`: text and filters that are not set are left out. */
export function searchArgs(coupleId: string, params: SearchParams) {
  const { filters, chapterRange } = params;
  const query = params.query.trim();
  return {
    target_couple: coupleId,
    ...(query ? { query } : {}),
    milestone_kinds: params.milestoneKinds,
    ...(filters.from ? { from_on: filters.from } : {}),
    ...(filters.to ? { to_on: filters.to } : {}),
    ...(chapterRange ? { chapter_from: chapterRange.from } : {}),
    ...(chapterRange?.to ? { chapter_to: chapterRange.to } : {}),
    ...(filters.type ? { entry_type: filters.type } : {}),
    with_photos: filters.withPhotos,
  };
}

/** Runs `search_story` as the member (RLS applies); null when the request failed. */
export async function searchStory(
  coupleId: string,
  params: SearchParams,
): Promise<SearchHit[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('search_story', searchArgs(coupleId, params));
  if (error) return null;
  return data.map((row) => ({
    kind: row.kind === 'milestone' ? 'milestone' : 'moment',
    id: row.id,
  }));
}

/** True when there is text or a filter, so results replace the timeline. */
export function isSearching(params: Pick<SearchParams, 'query' | 'filters'>): boolean {
  return params.query.trim() !== '' || activeFilterCount(params.filters) > 0;
}

export interface StorySearch {
  /** idle: nothing to search, the timeline shows. */
  status: 'idle' | 'loading' | 'ready' | 'error';
  hits: SearchHit[];
  /** True when there were more than `SEARCH_RESULT_LIMIT` results. */
  more: boolean;
}

export const IDLE_SEARCH: StorySearch = { status: 'idle', hits: [], more: false };

/** The last answer and the request it answers. */
export interface SearchAnswer {
  key: string;
  hits: SearchHit[] | null;
}

/**
 * What the page shows for the request `key`, given the last answer. While a newer request
 * runs, the previous results stay on screen.
 */
export function searchState(
  active: boolean,
  key: string,
  answer: SearchAnswer | null,
): StorySearch {
  if (!active) return IDLE_SEARCH;
  const hits = answer?.hits ?? [];
  const shown = {
    hits: hits.slice(0, SEARCH_RESULT_LIMIT),
    more: hits.length > SEARCH_RESULT_LIMIT,
  };
  if (answer?.key !== key) return { status: 'loading', ...shown };
  if (!answer.hits) return { status: 'error', hits: [], more: false };
  return { status: 'ready', ...shown };
}

/**
 * Debounced requests where only the latest counts: a request replaces the pending one,
 * and an answer to an older request is dropped.
 */
export function latestRequests<T>(delay: number) {
  let latest = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  return {
    request(run: () => Promise<T>, onAnswer: (value: T) => void) {
      const id = ++latest;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        void run().then((value) => {
          if (id === latest) onAnswer(value);
        });
      }, delay);
    },
    /** Drops the pending request and any answer still on its way. */
    cancel() {
      latest += 1;
      if (timer) clearTimeout(timer);
      timer = null;
    },
  };
}

/** Searches shortly after the text or the filters stop changing. */
export function useStorySearch(coupleId: string | null, params: SearchParams): StorySearch {
  const [answer, setAnswer] = useState<SearchAnswer | null>(null);
  const requests = useRef(latestRequests<SearchHit[] | null>(SEARCH_DEBOUNCE_MS));
  const active = coupleId !== null && isSearching(params);
  // One stable key for the effect: the inputs that change the request.
  const key = `${coupleId ?? ''}|${JSON.stringify(params)}`;

  useEffect(() => {
    const runner = requests.current;
    if (!active || !coupleId) {
      runner.cancel();
      return;
    }
    runner.request(
      () => searchStory(coupleId, params),
      (hits) => setAnswer({ key, hits }),
    );
    // `key` covers every field of `params`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, coupleId, key]);

  useEffect(() => () => requests.current.cancel(), []);

  return searchState(active, key, answer);
}
