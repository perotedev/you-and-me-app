import { useEffect, useState } from 'react';

import { avatarUrl } from './photo';

export interface AvatarLink {
  /** One-hour link, or undefined while it is fetched or when it could not be made. */
  url: string | undefined;
  /** The request finished without a link. */
  failed: boolean;
}

/** A short-lived link to a stored profile photo, fetched again when the path changes. */
export function useAvatarUrl(path: string | null): AvatarLink {
  const [loaded, setLoaded] = useState<{ path: string; url: string | null } | null>(null);

  useEffect(() => {
    if (!path) return;
    let active = true;
    void avatarUrl(path)
      .catch(() => null)
      .then((url) => {
        if (active) setLoaded({ path, url });
      });
    return () => {
      active = false;
    };
  }, [path]);

  if (!path || loaded?.path !== path) return { url: undefined, failed: false };
  return { url: loaded.url ?? undefined, failed: loaded.url === null };
}
