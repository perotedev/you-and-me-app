import { useRef, useState } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { formatDate } from 'shared';

import { Icon } from '@/components/icons';
import { numberLocale } from '@/i18n';
import { dateFromIso } from '@/lib/dates';

import { FiltersPanel, type ChapterOption } from './FiltersPanel';
import { activeFilterCount, type StoryFilters } from './search';

interface Chip {
  key: string;
  label: string;
  clear: Partial<StoryFilters>;
}

/** The chips of the filters that are set, each removing its own filter. */
function chipsOf(filters: StoryFilters, chapters: readonly ChapterOption[], t: TFunction): Chip[] {
  const date = (iso: string) => formatDate(dateFromIso(iso), 'short', numberLocale());
  const chips: Chip[] = [];
  if (filters.from || filters.to) {
    const label =
      filters.from && filters.to
        ? t('story.search.chipRange', { from: date(filters.from), to: date(filters.to) })
        : filters.from
          ? t('story.search.chipFrom', { date: date(filters.from) })
          : t('story.search.chipTo', { date: date(filters.to ?? '') });
    chips.push({ key: 'period', label, clear: { from: null, to: null } });
  }
  const chapter = chapters.find((option) => option.id === filters.chapterId);
  if (chapter) chips.push({ key: 'chapter', label: chapter.name, clear: { chapterId: null } });
  if (filters.type) {
    chips.push({
      key: 'type',
      label: filters.type === 'moment' ? t('story.search.moments') : t('story.search.milestones'),
      clear: { type: null },
    });
  }
  if (filters.withPhotos) {
    chips.push({
      key: 'photos',
      label: t('story.search.withPhotos'),
      clear: { withPhotos: false },
    });
  }
  return chips;
}

/** The search field, the "Filters" button and the chips of the filters that are set. */
export function SearchBar({
  query,
  onQuery,
  filters,
  onFilters,
  chapters,
}: {
  query: string;
  onQuery: (query: string) => void;
  filters: StoryFilters;
  onFilters: (filters: StoryFilters) => void;
  /** The couple's chapters, newest first. */
  chapters: readonly ChapterOption[];
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const count = activeFilterCount(filters);
  const chips = chipsOf(filters, chapters, t);
  const filtersLabel =
    count > 0 ? t('story.search.filtersCount', { count }) : t('story.search.filters');

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Icon
            name="search"
            className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-muted"
          />
          <input
            ref={field}
            type="search"
            aria-label={t('story.search.label')}
            placeholder={t('story.search.placeholder')}
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            className="w-full rounded-2xl border border-line bg-white py-3 pr-12 pl-11 text-ink outline-none placeholder:text-muted focus:border-accent [&::-webkit-search-cancel-button]:hidden"
          />
          {query ? (
            <button
              type="button"
              aria-label={t('story.search.clearText')}
              title={t('story.search.clearText')}
              onClick={() => {
                onQuery('');
                field.current?.focus();
              }}
              className="absolute top-1/2 right-2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-tint hover:text-accent"
            >
              <Icon name="close" className="h-4 w-4" />
            </button>
          ) : null}
        </div>
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
          className={`flex h-12 shrink-0 items-center gap-2 rounded-2xl px-4 text-sm font-semibold transition-colors ${count > 0 ? 'bg-accent text-white' : 'bg-white text-accent shadow-sm hover:bg-tint'}`}
        >
          <Icon name="filter" className="h-5 w-5" />
          {filtersLabel}
        </button>
      </div>
      {chips.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {chips.map((chip) => (
            <li key={chip.key}>
              <button
                type="button"
                aria-label={t('story.search.removeFilter', { name: chip.label })}
                onClick={() => onFilters({ ...filters, ...chip.clear })}
                className="flex items-center gap-1.5 rounded-full bg-tint py-1.5 pr-2.5 pl-3.5 text-sm font-semibold text-accent transition-colors hover:bg-accent hover:text-white"
              >
                {chip.label}
                <Icon name="close" className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {open ? (
        <FiltersPanel
          filters={filters}
          chapters={chapters}
          onApply={(next) => {
            onFilters(next);
            setOpen(false);
          }}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </div>
  );
}
