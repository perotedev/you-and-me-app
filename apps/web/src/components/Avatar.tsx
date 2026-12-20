import { useState } from 'react';

import type { Profile } from '@/auth/AuthProvider';

import { Icon } from './icons';

const AVATAR = 'h-20 w-20 rounded-full ring-4 ring-white';

/**
 * A round profile photo: the stored photo, else the Google picture, else the initial (also
 * when the photo cannot load). Without a profile (partner not joined) it is an empty circle.
 */
export function Avatar({
  profile,
  url,
  ready,
}: {
  profile?: Profile;
  url?: string;
  ready: boolean;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  if (!profile) {
    return (
      <div
        className={`${AVATAR} flex items-center justify-center bg-tint text-accent/40`}
        aria-hidden="true"
      >
        <Icon name="heart" className="h-8 w-8" />
      </div>
    );
  }
  const external = profile.avatar_path ? undefined : (profile.avatar_url ?? undefined);
  const src = url ?? external;
  const hasPhoto = Boolean(profile.avatar_path ?? profile.avatar_url);
  const failed = (ready && !src) || (src !== undefined && failedSrc === src);
  if (!hasPhoto || failed) {
    return (
      <div
        className={`${AVATAR} flex items-center justify-center bg-tint font-display text-3xl text-accent`}
        role="img"
        aria-label={profile.display_name}
      >
        {profile.display_name.slice(0, 1).toUpperCase()}
      </div>
    );
  }
  return (
    <div className={`${AVATAR} relative overflow-hidden`}>
      {loadedSrc === src ? null : <div className="skeleton absolute inset-0" aria-hidden="true" />}
      {src ? (
        <img
          src={src}
          alt={profile.display_name}
          referrerPolicy="no-referrer"
          onLoad={() => setLoadedSrc(src)}
          onError={() => setFailedSrc(src)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : null}
    </div>
  );
}
