import { useCallback, useEffect, useRef, useState } from 'react';
import { QuickAddButton } from '@/quickAdd/QuickAddButton';
import { useTranslation } from 'react-i18next';

import type { Couple } from '@/auth/AuthProvider';
import { Photo } from '@/components/Photo';
import { usePhotoViewer } from '@/components/PhotoViewer';
import { deletePhoto } from '@/data/write';
import { fetchGalleryPage, GALLERY_PAGE_SIZE, type GalleryPhoto } from '@/data/gallery';
import { useCoupleData, useCoupleReload } from '@/data/useCoupleData';
import { supabase } from '@/lib/supabase';
import { dateFromIso } from '@/lib/dates';
import { numberLocale } from '@/i18n';

const MEDIA_BUCKET = 'media';
const LINK_SECONDS = 60 * 60;
/** Starts the next page a little before the end of the grid comes into view. */
const PRELOAD_MARGIN = '600px';
const MONTH_FORMAT: Intl.DateTimeFormatOptions = { month: 'long', year: 'numeric' };

interface GalleryState {
  status: 'loading' | 'ready' | 'error';
  photos: GalleryPhoto[];
  /** Thumbnail links by thumb key. */
  thumbs: Map<string, string>;
  /** Thumb keys whose link request finished, with or without a link. */
  linked: Set<string>;
  done: boolean;
}

const INITIAL: GalleryState = {
  status: 'loading',
  photos: [],
  thumbs: new Map(),
  linked: new Set(),
  done: false,
};

async function thumbLinks(photos: GalleryPhoto[]): Promise<Map<string, string>> {
  const links = new Map<string, string>();
  if (!supabase || photos.length === 0) return links;
  const keys = photos.map((photo) => photo.thumbKey);
  const { data } = await supabase.storage
    .from(MEDIA_BUCKET)
    .createSignedUrls(keys, LINK_SECONDS)
    .catch(() => ({ data: null }));
  data?.forEach((entry, index) => {
    const key = keys[index];
    if (key && entry.signedUrl) links.set(key, entry.signedUrl);
  });
  return links;
}

/**
 * The couple's photos, newest first, a page at a time, as in the app's gallery. When the
 * couple's entries change (`version`), the first page loads again and replaces the grid.
 */
function useGallery(coupleId: string, version: number) {
  const [state, setState] = useState<GalleryState>(INITIAL);
  const stateRef = useRef(state);
  const busy = useRef(false);
  // Pages from before a reset are dropped when they arrive.
  const generation = useRef(0);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const load = useCallback(
    async (fresh: boolean) => {
      const current = stateRef.current;
      if (!fresh && (busy.current || current.done)) return;
      const run = fresh ? ++generation.current : generation.current;
      busy.current = true;
      try {
        const page = await fetchGalleryPage(
          coupleId,
          fresh ? null : (current.photos.at(-1) ?? null),
        );
        if (run !== generation.current) return;
        // The grid shows the new photos (with skeletons) before their links arrive.
        setState((previous) => ({
          ...previous,
          status: 'ready',
          photos: fresh ? page : [...previous.photos, ...page],
          done: page.length < GALLERY_PAGE_SIZE,
        }));
        const links = await thumbLinks(page);
        if (run !== generation.current) return;
        setState((previous) => ({
          ...previous,
          thumbs: new Map([...previous.thumbs, ...links]),
          linked: new Set([...previous.linked, ...page.map((photo) => photo.thumbKey)]),
        }));
      } catch {
        if (run === generation.current) {
          setState((previous) => ({
            ...previous,
            status: previous.photos.length ? 'ready' : 'error',
          }));
        }
      } finally {
        if (run === generation.current) busy.current = false;
      }
    },
    [coupleId],
  );

  const loadMore = useCallback(() => load(false), [load]);

  const retry = useCallback(() => {
    setState(INITIAL);
    stateRef.current = INITIAL;
    void load(true);
  }, [load]);

  useEffect(() => {
    void load(true);
  }, [load]);

  // The store's first load (version 0 to 1) is not a change; later versions are.
  const seen = useRef(version);
  useEffect(() => {
    const previous = seen.current;
    seen.current = version;
    if (previous !== 0 && previous !== version) void load(true);
  }, [version, load]);

  return { ...state, loadMore, retry };
}

/** Month headings: the photos grouped by the month of their day, keeping the order. */
function byMonth(photos: GalleryPhoto[]): { month: string; items: number[] }[] {
  const groups: { month: string; items: number[] }[] = [];
  photos.forEach((photo, index) => {
    const month = photo.sortOn.slice(0, 7);
    const last = groups.at(-1);
    if (last?.month === month) last.items.push(index);
    else groups.push({ month, items: [index] });
  });
  return groups;
}

export function GalleryPage({ couple }: { couple: Couple }) {
  const { t } = useTranslation();
  const { reload, version } = useCoupleReload();
  const gallery = useGallery(couple.id, version);
  // The entries behind the photos, for the viewer's info; the grid does not wait for them.
  const entries = useCoupleData();
  const viewer = usePhotoViewer(entries.status === 'ready' ? entries.data : null, {
    onDelete: async (photo) => {
      const ok = await deletePhoto(photo.id);
      // The entries and this grid load again (a new `version`).
      if (ok) await reload();
      return ok;
    },
  });
  const end = useRef<HTMLDivElement>(null);
  const { loadMore, done, status } = gallery;

  useEffect(() => {
    const target = end.current;
    if (!target || done || status !== 'ready') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void loadMore();
      },
      { rootMargin: PRELOAD_MARGIN },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [loadMore, done, status, gallery.photos.length]);

  const monthName = (month: string) =>
    new Intl.DateTimeFormat(numberLocale(), MONTH_FORMAT).format(dateFromIso(`${month}-01`));

  return (
    <div className="flex flex-col gap-5">
      {viewer.element}
      <QuickAddButton />
      <header>
        <h1 className="font-display text-4xl font-bold text-ink">{t('web.nav.photos')}</h1>
      </header>
      {status === 'loading' ? (
        <div className="grid grid-cols-3 gap-1.5" aria-busy="true" aria-label={t('web.loading')}>
          {Array.from({ length: 12 }, (_, index) => (
            <div key={index} className="skeleton aspect-square rounded-xl" />
          ))}
        </div>
      ) : null}
      {status === 'error' ? (
        <div className="card flex flex-col items-center gap-4 p-6 text-center">
          <p className="text-ink">{t('gallery.loadError')}</p>
          <button type="button" className="btn-soft" onClick={gallery.retry}>
            {t('web.retry')}
          </button>
        </div>
      ) : null}
      {status === 'ready' && gallery.photos.length === 0 ? (
        <p className="card p-6 text-center text-muted">{t('web.gallery.empty')}</p>
      ) : null}
      {byMonth(gallery.photos).map((group) => (
        <section key={group.month} className="flex flex-col gap-2">
          <h2 className="text-sm font-bold tracking-[0.15em] text-muted uppercase">
            {monthName(group.month)}
          </h2>
          <div className="grid grid-cols-3 gap-1.5">
            {group.items.map((index) => {
              const photo = gallery.photos[index];
              if (!photo) return null;
              const url = gallery.thumbs.get(photo.thumbKey);
              return (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => viewer.open(gallery.photos, index)}
                  aria-label={t('web.viewer.position', {
                    index: index + 1,
                    total: gallery.photos.length,
                  })}
                  className="overflow-hidden rounded-xl"
                >
                  <Photo
                    src={url}
                    failed={gallery.linked.has(photo.thumbKey) && !url}
                    className="aspect-square w-full"
                  />
                </button>
              );
            })}
          </div>
        </section>
      ))}
      {status === 'ready' && !done ? (
        <div ref={end} className="py-4 text-center text-sm text-muted" aria-live="polite">
          {t('web.gallery.more')}
        </div>
      ) : null}
    </div>
  );
}
