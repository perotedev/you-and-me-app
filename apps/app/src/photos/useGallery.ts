import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useAuth } from '@/auth';
import { supabaseStorage } from '@/media';

import { fetchGalleryPage, GALLERY_PAGE_SIZE, type GalleryPhoto } from './gallery';

interface GalleryState {
  status: 'loading' | 'ready' | 'error';
  photos: GalleryPhoto[];
  /** Thumbnail links by media id, fetched once per page. */
  thumbs: Map<string, string>;
  /** Ids whose page got its links: a photo here without a link could not be loaded. */
  linked: Set<string>;
  /** Every photo is loaded. */
  done: boolean;
}

const INITIAL: GalleryState = {
  status: 'loading',
  photos: [],
  thumbs: new Map(),
  linked: new Set(),
  done: false,
};

export interface UseGallery extends GalleryState {
  /** Loads the next page, if any. */
  loadMore: () => void;
  /** Loads the first pages again, as many photos as are on screen. */
  reload: () => Promise<void>;
  /** Takes a deleted photo out of the list. */
  drop: (id: string) => void;
}

/** The couple's photos, newest first, loaded a page at a time. */
export function useGallery(): UseGallery {
  const { couple } = useAuth();
  const coupleId = couple?.id ?? null;
  const [state, setState] = useState<GalleryState>(INITIAL);
  // The latest state, for the loaders: they run outside render.
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);
  const busy = useRef(false);

  /** One page with its thumbnail links, or null on error. */
  const page = useCallback(
    async (after: GalleryPhoto | undefined) => {
      if (!coupleId) return null;
      const photos = await fetchGalleryPage(
        coupleId,
        after ? { sortOn: after.sortOn, sortAt: after.sortAt, id: after.id } : null,
      );
      if (!photos) return null;
      const thumbs = await supabaseStorage
        .viewUrls(photos, 'thumb')
        .catch(() => new Map<string, string>());
      return { photos, thumbs };
    },
    [coupleId],
  );

  const reload = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      // Reload as many photos as are on screen, so the list does not jump back to the top.
      const wanted = Math.max(stateRef.current.photos.length, 1);
      const photos: GalleryPhoto[] = [];
      const thumbs = new Map<string, string>();
      let done = false;
      while (photos.length < wanted) {
        const next = await page(photos.at(-1));
        if (!next) {
          setState((current) => ({
            ...current,
            status: current.status === 'ready' ? 'ready' : 'error',
          }));
          return;
        }
        photos.push(...next.photos);
        for (const [id, url] of next.thumbs) thumbs.set(id, url);
        if (next.photos.length < GALLERY_PAGE_SIZE) {
          done = true;
          break;
        }
      }
      setState({
        status: 'ready',
        photos,
        thumbs,
        linked: new Set(photos.map((photo) => photo.id)),
        done,
      });
    } finally {
      busy.current = false;
    }
  }, [page]);

  const loadMore = useCallback(() => {
    const current = stateRef.current;
    if (busy.current || current.done || current.status !== 'ready') return;
    busy.current = true;
    void page(current.photos.at(-1))
      .then((next) => {
        // A failed page is tried again on the next scroll to the end.
        if (!next) return;
        setState((state) => {
          const known = new Set(state.photos.map((photo) => photo.id));
          const added = next.photos.filter((photo) => !known.has(photo.id));
          const thumbs = new Map(state.thumbs);
          for (const [id, url] of next.thumbs) thumbs.set(id, url);
          const linked = new Set(state.linked);
          for (const photo of added) linked.add(photo.id);
          return {
            ...state,
            photos: [...state.photos, ...added],
            thumbs,
            linked,
            done: next.photos.length < GALLERY_PAGE_SIZE,
          };
        });
      })
      .finally(() => {
        busy.current = false;
      });
  }, [page]);

  const drop = useCallback((id: string) => {
    setState((state) => ({ ...state, photos: state.photos.filter((photo) => photo.id !== id) }));
  }, []);

  // New photos or entries may have been added elsewhere: reload when the tab is shown again.
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { ...state, loadMore, reload, drop };
}
