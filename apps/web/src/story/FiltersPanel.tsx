import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';

import { DateField, KindChips, Switch } from '@/components/form/fields';
import { Icon } from '@/components/icons';

import { NO_FILTERS, type EntryType, type StoryFilters } from './search';

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex="0"]';

/** A chapter the filter can choose: its id and its shown name. */
export interface ChapterOption {
  id: string;
  name: string;
}

/** The radio value for "not set": a filter value is never empty. */
const ANY = '';

/**
 * The filters, edited as a draft: "Apply" hands it back, closing (button, backdrop, Esc)
 * drops it. Focus stays inside and goes back to the opener on close.
 */
export function FiltersPanel({
  filters,
  chapters,
  onApply,
  onClose,
}: {
  filters: StoryFilters;
  /** The couple's chapters, newest first. */
  chapters: readonly ChapterOption[];
  onApply: (filters: StoryFilters) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  const [draft, setDraft] = useState(filters);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    first.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab' || !panel.current) return;
      const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
      const head = items[0];
      const tail = items.at(-1);
      if (!head || !tail) return;
      if (event.shiftKey && document.activeElement === head) {
        event.preventDefault();
        tail.focus();
      } else if (!event.shiftKey && document.activeElement === tail) {
        event.preventDefault();
        head.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      opener?.focus();
    };
  }, []);

  const set = (patch: Partial<StoryFilters>) => {
    setError(null);
    setDraft((current) => ({ ...current, ...patch }));
  };

  function apply() {
    if (draft.from && draft.to && draft.to < draft.from) {
      setError(t('moments.errors.invalidPeriod'));
      return;
    }
    onApply(draft);
  }

  const types: { value: EntryType | typeof ANY; label: string }[] = [
    { value: ANY, label: t('story.search.all') },
    { value: 'moment', label: t('story.search.moments') },
    { value: 'milestone', label: t('story.search.milestones') },
  ];
  const chapterOptions = [
    { value: ANY, label: t('story.search.anyChapter') },
    ...chapters.map((chapter) => ({ value: chapter.id, label: chapter.name })),
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="card flex max-h-[90dvh] w-full max-w-md flex-col gap-5 overflow-y-auto rounded-b-none bg-white p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:rounded-b-3xl"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id={titleId} className="font-display text-2xl font-bold text-ink">
            {t('story.search.filters')}
          </h2>
          <button
            ref={first}
            type="button"
            aria-label={t('actions.close')}
            title={t('actions.close')}
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-tint hover:text-accent"
          >
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-2 font-semibold text-ink">{t('story.search.period')}</legend>
          <div className="grid grid-cols-2 gap-3">
            <DateField
              label={t('story.search.from')}
              value={draft.from ?? ''}
              onChange={(value) => set({ from: value || null })}
            />
            <DateField
              label={t('story.search.to')}
              value={draft.to ?? ''}
              onChange={(value) => set({ to: value || null })}
              error={error}
            />
          </div>
          {draft.from || draft.to ? (
            <button
              type="button"
              className="self-start text-sm font-semibold text-accent underline-offset-4 hover:underline"
              onClick={() => set({ from: null, to: null })}
            >
              {t('story.search.clearDates')}
            </button>
          ) : null}
        </fieldset>

        {chapters.length > 0 ? (
          <KindChips
            label={t('story.search.chapter')}
            options={chapterOptions}
            value={draft.chapterId ?? ANY}
            onChange={(value) => set({ chapterId: value || null })}
          />
        ) : null}

        <KindChips
          label={t('story.search.type')}
          options={types}
          value={draft.type ?? ANY}
          onChange={(value) => set({ type: value || null })}
        />

        <Switch
          label={t('story.search.withPhotos')}
          value={draft.withPhotos}
          onChange={(value) => set({ withPhotos: value })}
        />

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn-soft" onClick={() => onApply(NO_FILTERS)}>
            {t('story.search.clearFilters')}
          </button>
          <button type="button" className="btn" onClick={apply}>
            {t('story.search.apply')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
