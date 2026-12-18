import { useState } from 'react';

interface Props {
  /** The link; undefined while it is being fetched. */
  src: string | undefined;
  /** The link could not be made: keep the placeholder still. */
  failed?: boolean;
  alt?: string;
  className?: string;
}

/** A stored photo with a skeleton in its place until it has loaded. */
export function Photo({ src, failed = false, alt = '', className = '' }: Props) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [errorSrc, setErrorSrc] = useState<string | null>(null);
  const loaded = src !== undefined && loadedSrc === src;
  const broken = failed || (src !== undefined && errorSrc === src);
  return (
    <div className={`relative overflow-hidden ${className}`}>
      {loaded ? null : (
        <div className={`absolute inset-0 ${broken ? 'bg-tint' : 'skeleton'}`} aria-hidden="true" />
      )}
      {src && !broken ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoadedSrc(src)}
          onError={() => setErrorSrc(src)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
        />
      ) : null}
    </div>
  );
}
