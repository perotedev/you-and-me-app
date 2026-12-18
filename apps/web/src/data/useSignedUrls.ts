import { useEffect, useState } from 'react';

import { supabase } from '@/lib/supabase';

const LINK_SECONDS = 60 * 60;

export interface SignedUrls {
  /** Links by storage path. */
  urls: Map<string, string>;
  /** The request finished: a path without a link could not be loaded. */
  ready: boolean;
}

const NONE = new Map<string, string>();

/** One-hour links to stored files (thumbnails or profile photos), fetched in one request. */
export function useSignedUrls(bucket: string, paths: string[]): SignedUrls {
  const key = `${bucket}:${paths.join(',')}`;
  const [loaded, setLoaded] = useState<{ key: string; urls: Map<string, string> } | null>(null);

  useEffect(() => {
    const client = supabase;
    const list = key
      .slice(bucket.length + 1)
      .split(',')
      .filter(Boolean);
    if (!client || list.length === 0) return;
    let active = true;
    void client.storage
      .from(bucket)
      .createSignedUrls(list, LINK_SECONDS)
      .then(({ data }) => {
        const urls = new Map<string, string>();
        data?.forEach((entry, index) => {
          const path = list[index];
          if (path && entry.signedUrl) urls.set(path, entry.signedUrl);
        });
        if (active) setLoaded({ key, urls });
      });
    return () => {
      active = false;
    };
  }, [bucket, key]);

  if (paths.length === 0) return { urls: NONE, ready: true };
  return loaded?.key === key ? { urls: loaded.urls, ready: true } : { urls: NONE, ready: false };
}
