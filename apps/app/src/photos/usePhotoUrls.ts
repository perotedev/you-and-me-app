import { useEffect, useState } from 'react';

import { supabaseStorage, type MediaItem } from '@/media';

const NONE = new Map<string, string>();

export interface PhotoUrls {
  /** Links by media id. */
  urls: Map<string, string>;
  /** The request finished: a photo without a link here could not be loaded. */
  ready: boolean;
}

/**
 * Short-lived links for photos, keyed by media id. Links live only in memory and expire
 * within an hour; they are fetched again when the photos change.
 */
export function usePhotoUrls(items: MediaItem[], variant: 'thumb' | 'full'): PhotoUrls {
  const [loaded, setLoaded] = useState<{ key: string; urls: Map<string, string> }>({
    key: '',
    urls: NONE,
  });
  const key = `${variant}:${items.map((item) => item.id).join(',')}`;

  useEffect(() => {
    if (items.length === 0) return;
    let active = true;
    void supabaseStorage
      .viewUrls(items, variant)
      .catch(() => NONE)
      .then((urls) => {
        if (active) setLoaded({ key, urls });
      });
    return () => {
      active = false;
    };
    // `key` stands for `items` and `variant`: a new array with the same photos needs no new links.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return loaded.key === key ? { urls: loaded.urls, ready: true } : { urls: NONE, ready: false };
}
