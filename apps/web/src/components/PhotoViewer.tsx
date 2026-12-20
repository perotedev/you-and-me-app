import { AnimatePresence, motion, useReducedMotion, type PanInfo } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { ConfirmDialog } from '@/components/form/ConfirmDialog';
import { Icon } from '@/components/icons';
import { fetchFullLinks, type FullLinks } from '@/data/fullPhotos';
import { photoInfo } from '@/data/photoInfo';
import type { CoupleData, Photo } from '@/data/story';
import { useSignedUrls } from '@/data/useSignedUrls';
import { numberLocale } from '@/i18n';
import { sharePhoto } from '@/lib/share';

const MEDIA_BUCKET = 'media';
/** How far (px) or how fast (px/s) a drag must go to change photo. */
const SWIPE_DISTANCE = 80;
const SWIPE_SPEED = 500;
const DRAG_AXIS = 'x';
const NEXT_KEYS = new Set(['ArrowRight']);
const PREVIOUS_KEYS = new Set(['ArrowLeft']);
const CLOSE_KEY = 'Escape';

export interface ViewerList {
  photos: Photo[];
  index: number;
}

interface Props extends ViewerList {
  /** The couple's entries, for the info under each photo; null while not loaded. */
  data: CoupleData | null;
  /** The info's title opens the photo's moment or milestone. */
  linkEntries: boolean;
  /** Offers "Delete photo"; resolves false when the photo was not deleted. */
  onDelete?: (photo: Photo) => Promise<boolean>;
  onClose: () => void;
}

function Arrow({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2">
      <path d={direction === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
    </svg>
  );
}

/** Full-size photos over the page: swipe, arrow keys or buttons to move, Esc to close. */
function Viewer({ photos: given, index: start, data, linkEntries, onDelete, onClose }: Props) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(start);
  // Photos deleted while the viewer is open leave its list at once.
  const [deleted, setDeleted] = useState<ReadonlySet<string>>(() => new Set());
  const photos = useMemo(
    () => (deleted.size === 0 ? given : given.filter((item) => !deleted.has(item.id))),
    [given, deleted],
  );
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);
  // Esc and the arrows belong to the confirmation while it is open.
  const confirmingRef = useRef(false);
  useEffect(() => {
    confirmingRef.current = confirming;
  }, [confirming]);
  const [links, setLinks] = useState<FullLinks>(() => new Map());
  const [loaded, setLoaded] = useState<Set<string>>(() => new Set());
  const [sharing, setSharing] = useState(false);
  const [shareError, setShareError] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const thumbs = useSignedUrls(
    MEDIA_BUCKET,
    photos.map((photo) => photo.thumbKey),
  );
  const photo = photos[index];
  const count = photos.length;

  const go = useCallback(
    (step: number) => {
      setShareError(false);
      setIndex((current) => Math.min(Math.max(current + step, 0), count - 1));
    },
    [count],
  );

  // The shown photo and its neighbours, each fetched once.
  useEffect(() => {
    const wanted = [photos[index - 1], photos[index], photos[index + 1]].filter(
      (item): item is Photo => item !== undefined && !links.has(item.id),
    );
    if (wanted.length === 0) return;
    let active = true;
    void fetchFullLinks(wanted).then((fetched) => {
      if (active) setLinks((current) => new Map([...current, ...fetched]));
    });
    return () => {
      active = false;
    };
  }, [index, photos, links]);

  // Focus moves into the dialog, the page behind stops scrolling, and focus returns on close.
  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (confirmingRef.current) return;
      if (event.key === CLOSE_KEY) onClose();
      else if (NEXT_KEYS.has(event.key)) go(1);
      else if (PREVIOUS_KEYS.has(event.key)) go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, onClose]);

  function onDragEnd(_event: unknown, info: PanInfo) {
    if (info.offset.x < -SWIPE_DISTANCE || info.velocity.x < -SWIPE_SPEED) go(1);
    else if (info.offset.x > SWIPE_DISTANCE || info.velocity.x > SWIPE_SPEED) go(-1);
  }

  if (!photo) return null;
  const full = links.get(photo.id);
  const thumb = thumbs.urls.get(photo.thumbKey);
  const showsFull = typeof full === 'string' && loaded.has(photo.id);
  const failed = full === null;
  const info = data ? photoInfo(photo, data, t, numberLocale()) : null;

  function markLoaded(id: string) {
    setLoaded((current) => (current.has(id) ? current : new Set(current).add(id)));
  }

  async function onConfirmDelete(target: Photo) {
    if (!onDelete) return;
    setDeleting(true);
    setDeleteFailed(false);
    const ok = await onDelete(target);
    setDeleting(false);
    if (!ok) {
      setDeleteFailed(true);
      return;
    }
    setConfirming(false);
    const left = photos.length - 1;
    if (left === 0) {
      onClose();
      return;
    }
    setDeleted((current) => new Set(current).add(target.id));
    // The next photo takes its place; at the end, the previous one.
    setIndex((current) => Math.min(current, left - 1));
  }

  async function onShare(id: string, url: string) {
    setSharing(true);
    setShareError(false);
    try {
      await sharePhoto(id, url);
    } catch {
      setShareError(true);
    }
    setSharing(false);
  }

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={t('web.viewer.label')}
      className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white"
      initial={reduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={reduced ? { opacity: 1 } : { opacity: 0 }}
    >
      <div className="flex items-center justify-between px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2">
        <p className="text-sm font-semibold text-white/80 tabular-nums" aria-live="polite">
          {count > 1 ? t('web.viewer.position', { index: index + 1, total: count }) : null}
        </p>
        <div className="flex items-center gap-2">
          {typeof full === 'string' ? (
            <button
              type="button"
              disabled={sharing}
              onClick={() => void onShare(photo.id, full)}
              className="flex h-11 items-center gap-2 rounded-full bg-white/10 px-4 text-sm font-semibold disabled:opacity-60"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 15V4M8 8l4-4 4 4M5 12v7h14v-7" />
              </svg>
              {sharing ? t('moments.gallery.sharing') : t('moments.gallery.share')}
            </button>
          ) : null}
          {onDelete ? (
            <button
              type="button"
              onClick={() => {
                setDeleteFailed(false);
                setConfirming(true);
              }}
              aria-label={t('moments.detail.deletePhoto')}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10"
            >
              <Icon name="trash" className="h-5 w-5" />
            </button>
          ) : null}
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={t('actions.close')}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-2xl"
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
      </div>
      {shareError ? (
        <p role="alert" className="mx-4 rounded-2xl bg-white/10 px-4 py-2 text-sm">
          {t('media.errors.shareFailed')}
        </p>
      ) : null}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden">
        <motion.div
          key={photo.id}
          className="relative flex h-full w-full items-center justify-center px-2"
          drag={count > 1 ? DRAG_AXIS : false}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.6}
          onDragEnd={onDragEnd}
          initial={reduced ? false : { opacity: 0.4 }}
          animate={{ opacity: 1 }}
        >
          {failed ? (
            <p className="max-w-xs text-center text-white/80">
              {photo.provider === 'gdrive' ? t('moments.gallery.unavailable') : t('web.error')}
            </p>
          ) : (
            <>
              {!showsFull && thumb ? (
                <img src={thumb} alt="" className="absolute max-h-full max-w-full object-contain" />
              ) : null}
              {typeof full === 'string' ? (
                <img
                  // Also catches a photo already decoded from the cache, whose load event can
                  // come before React listens to it.
                  ref={(element) => {
                    if (element?.complete && element.naturalWidth > 0) markLoaded(photo.id);
                  }}
                  src={full}
                  alt=""
                  draggable={false}
                  onLoad={() => markLoaded(photo.id)}
                  onError={() => setLinks((current) => new Map(current).set(photo.id, null))}
                  className="relative max-h-full max-w-full object-contain select-none"
                />
              ) : null}
              {!showsFull ? (
                <div
                  className="pointer-events-none absolute inset-0 m-auto h-10 w-10 animate-spin rounded-full border-[3px] border-white/30 border-t-white motion-reduce:animate-none"
                  role="status"
                  aria-label={t('web.loading')}
                />
              ) : null}
            </>
          )}
        </motion.div>
        {index > 0 ? (
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label={t('actions.previous')}
            className="absolute left-2 flex h-11 w-11 items-center justify-center rounded-full bg-white/10"
          >
            <Arrow direction="left" />
          </button>
        ) : null}
        {index < count - 1 ? (
          <button
            type="button"
            onClick={() => go(1)}
            aria-label={t('actions.next')}
            className="absolute right-2 flex h-11 w-11 items-center justify-center rounded-full bg-white/10"
          >
            <Arrow direction="right" />
          </button>
        ) : null}
      </div>
      {info ? (
        <div className="mx-auto w-full max-w-xl px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {linkEntries ? (
            <Link
              to={`/${photo.entry.kind === 'moment' ? 'moments' : 'milestones'}/${photo.entry.id}`}
              aria-label={`${info.title}. ${
                photo.entry.kind === 'moment'
                  ? t('moments.form.openMoment')
                  : t('web.viewer.openMilestone')
              }`}
              className="font-display text-xl font-semibold underline decoration-white/40 underline-offset-4 hover:decoration-white"
            >
              {info.title}
            </Link>
          ) : (
            <p className="font-display text-xl font-semibold">{info.title}</p>
          )}
          <p className="text-sm text-white/75">{info.when}</p>
          {info.description ? (
            <p className="mt-1 line-clamp-3 text-sm whitespace-pre-line text-white/90">
              {info.description}
            </p>
          ) : null}
          <p className="mt-1 text-sm text-white/75">{info.chapter}</p>
          {info.takenOn ? <p className="text-sm text-white/60">{info.takenOn}</p> : null}
        </div>
      ) : (
        <div className="h-[max(1rem,env(safe-area-inset-bottom))]" />
      )}
      {confirming ? (
        <ConfirmDialog
          title={t('moments.detail.deletePhotoTitle')}
          body={t('moments.detail.deletePhotoBody')}
          confirmLabel={deleting ? t('web.entry.deleting') : t('moments.detail.deletePhoto')}
          cancelLabel={t('moments.detail.cancel')}
          busy={deleting}
          error={deleteFailed ? t('media.errors.generic') : null}
          onConfirm={() => void onConfirmDelete(photo)}
          onCancel={() => setConfirming(false)}
        />
      ) : null}
    </motion.div>
  );
}

/**
 * One viewer for a page: `open(photos, index)` shows it, `element` goes anywhere in the page.
 * With `linkEntries`, the title under each photo opens its moment or milestone.
 */
export function usePhotoViewer(
  data: CoupleData | null,
  {
    linkEntries = true,
    onDelete,
  }: { linkEntries?: boolean; onDelete?: (photo: Photo) => Promise<boolean> } = {},
) {
  const [list, setList] = useState<ViewerList | null>(null);
  const open = useCallback((photos: Photo[], index: number) => {
    if (photos.length > 0) setList({ photos, index });
  }, []);
  const close = useCallback(() => setList(null), []);
  const element = createPortal(
    <AnimatePresence>
      {list ? (
        <Viewer
          key="viewer"
          photos={list.photos}
          index={list.index}
          data={data}
          linkEntries={linkEntries}
          onDelete={onDelete}
          onClose={close}
        />
      ) : null}
    </AnimatePresence>,
    document.body,
  );
  return { open, element };
}
