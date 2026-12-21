import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { Icon } from './icons';

export const STORY_PATH = '/story';

/**
 * Back to where the member came from, or to `fallback` (the Story by default) when the screen
 * was opened directly.
 */
export function useBack(fallback: string = STORY_PATH): () => void {
  const navigate = useNavigate();
  return useCallback(() => {
    // React Router numbers its history entries; 0 is the first page of this visit.
    const index = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (index > 0) void navigate(-1);
    else void navigate(fallback, { replace: true });
  }, [navigate, fallback]);
}

/** A screen opened over the tabs: a Back button, the title and the content, no tab bar. */
export function Screen({
  title,
  actions,
  backTo,
  children,
}: {
  /** Empty while the entry loads. */
  title: string;
  /** Buttons at the top right, such as Edit. */
  actions?: React.ReactNode;
  /** Where Back goes when the screen was opened directly; the Story by default. */
  backTo?: string;
  children: React.ReactNode;
}) {
  const { t } = useTranslation();
  const back = useBack(backTo);
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col gap-5 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))]">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={back}
          aria-label={t('story.back')}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white/80 text-accent shadow-sm transition-colors hover:bg-tint"
        >
          <Icon name="back" />
        </button>
        {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
      </div>
      {title ? <h1 className="font-display text-4xl font-bold text-ink">{title}</h1> : null}
      {children}
    </div>
  );
}

/** An entry that is gone or not the member's: a short message and the way back to the Story. */
export function GoneView({ message }: { message: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <div className="card flex flex-col items-center gap-4 p-6 text-center">
      <p className="text-ink">{message}</p>
      <button
        type="button"
        className="btn-soft"
        onClick={() => void navigate(STORY_PATH, { replace: true })}
      >
        {t('web.entry.backToStory')}
      </button>
    </div>
  );
}

/** `?date=` on a new entry's address: the day it starts on (a chapter's first day). */
export const DATE_PARAM = 'date';
