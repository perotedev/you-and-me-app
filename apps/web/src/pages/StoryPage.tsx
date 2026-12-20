import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import {
  buildStory,
  chapterKindKey,
  formatDate,
  localToday,
  matchingMilestoneKinds,
  MILESTONE_KINDS,
  milestoneKindKey,
} from 'shared';

import type { Couple } from '@/auth/AuthProvider';
import { AddMenu } from '@/components/AddMenu';
import { FadeIn } from '@/components/bits/FadeIn';
import { Icon } from '@/components/icons';
import { StatusView } from '@/components/StatusView';
import { EntryRow, type Entry } from '@/story/EntryRow';
import type { CoupleData } from '@/data/story';
import { useCoupleData } from '@/data/useCoupleData';
import { useSignedUrls, type SignedUrls } from '@/data/useSignedUrls';
import { dateFromIso } from '@/lib/dates';
import { numberLocale } from '@/i18n';
import { SearchBar } from '@/story/SearchBar';
import { NO_FILTERS, useStorySearch, type StoryFilters } from '@/story/search';

const MEDIA_BUCKET = 'media';

/** The search kept in the Story's history entry, so coming back restores it. */
interface SavedSearch {
  query: string;
  filters: StoryFilters;
}

function savedSearch(state: unknown): SavedSearch | null {
  const saved = (state as { search?: SavedSearch } | null)?.search;
  return saved && typeof saved.query === 'string' && saved.filters ? saved : null;
}

/**
 * Text and filters, restored from the history entry and written back to it on change. The
 * address is left alone, so the text never reaches the hosting logs.
 */
function useSavedSearch() {
  const location = useLocation();
  const [initial] = useState(() => savedSearch(location.state));
  const [query, setQuery] = useState(initial?.query ?? '');
  const [filters, setFilters] = useState<StoryFilters>(initial?.filters ?? NO_FILTERS);
  useEffect(() => {
    // React Router keeps its own state under `usr`; the rest of the entry stays as it is.
    const current = (window.history.state ?? {}) as { usr?: Record<string, unknown> };
    window.history.replaceState(
      { ...current, usr: { ...current.usr, search: { query, filters } } },
      '',
    );
  }, [query, filters]);
  return { query, setQuery, filters, setFilters };
}

/** "Add milestone" or "Add moment" in a chapter, starting on the chapter's first day. */
function AddHere({ to, label, icon }: { to: string; label: string; icon: 'star' | 'heart' }) {
  return (
    <Link
      to={to}
      aria-label={label}
      title={label}
      className="flex h-10 w-10 items-center justify-center rounded-full bg-tint text-accent transition-colors hover:bg-accent hover:text-white"
    >
      <span className="relative">
        <Icon name={icon} className="h-5 w-5" />
        <Icon name="plus" className="absolute -right-2 -bottom-2 h-3.5 w-3.5" />
      </span>
    </Link>
  );
}

function entryKey(entry: Entry): string {
  return entry.kind === 'moment' ? entry.moment.id : entry.milestone.id;
}

export function StoryPage({ couple }: { couple: Couple }) {
  const state = useCoupleData();
  const data = state.status === 'ready' ? state.data : null;
  const thumbs = useSignedUrls(
    MEDIA_BUCKET,
    data
      ? [...data.moments, ...data.milestones].flatMap((entry) =>
          entry.photos[0] ? [entry.photos[0].thumbKey] : [],
        )
      : [],
  );
  if (state.status !== 'ready') return <StatusView state={state} />;
  return <StoryView coupleId={couple.id} data={state.data} thumbs={thumbs} />;
}

function StoryView({
  coupleId,
  data,
  thumbs,
}: {
  coupleId: string;
  data: CoupleData;
  thumbs: SignedUrls;
}) {
  const { t } = useTranslation();
  const { query, setQuery, filters, setFilters } = useSavedSearch();

  const story = buildStory(data.chapters, data.milestones, localToday(), data.moments);
  const chapters = [...story.chapters].reverse();
  const date = (iso: string) => formatDate(dateFromIso(iso), 'long', numberLocale());
  const chapterName = (chapter: (typeof chapters)[number]['chapter']) =>
    chapter.title ?? t(chapterKindKey(chapter.kind));

  // A chapter filter is its dates: from its start to its last day (open while current).
  const filterChapter = story.chapters.find(({ chapter }) => chapter.id === filters.chapterId);
  const search = useStorySearch(coupleId, {
    query,
    milestoneKinds: matchingMilestoneKinds(query, MILESTONE_KINDS, (kind) =>
      t(milestoneKindKey(kind)),
    ),
    filters,
    chapterRange: filterChapter
      ? { from: filterChapter.chapter.startedOn, to: filterChapter.endsOn }
      : null,
  });
  const searching = search.status !== 'idle';
  const momentsById = new Map(data.moments.map((moment) => [moment.id, moment]));
  const milestonesById = new Map(data.milestones.map((milestone) => [milestone.id, milestone]));
  // Results whose entry is not loaded yet are skipped until the next reload.
  const results = search.hits.flatMap<Entry>((hit) => {
    if (hit.kind === 'moment') {
      const moment = momentsById.get(hit.id);
      return moment ? [{ kind: 'moment', moment }] : [];
    }
    const milestone = milestonesById.get(hit.id);
    return milestone ? [{ kind: 'milestone', milestone }] : [];
  });
  const clearSearch = () => {
    setQuery('');
    setFilters(NO_FILTERS);
  };

  return (
    // Bottom space so the last entry clears the "+" button.
    <div className="flex flex-col gap-5 pb-20">
      <AddMenu />
      <header>
        <h1 className="font-display text-4xl font-bold text-ink">{t('story.title')}</h1>
      </header>
      <SearchBar
        query={query}
        onQuery={setQuery}
        filters={filters}
        onFilters={setFilters}
        chapters={chapters.map(({ chapter }) => ({ id: chapter.id, name: chapterName(chapter) }))}
      />
      {searching ? (
        <section className="flex flex-col gap-2.5" aria-label={t('story.search.label')}>
          <p role="status" aria-live="polite" className="px-1 text-sm text-muted">
            {search.status === 'ready' && results.length > 0
              ? t('story.search.results', { count: results.length })
              : search.status === 'loading' && results.length === 0
                ? t('web.loading')
                : ''}
          </p>
          {search.status === 'error' ? (
            <p role="alert" className="px-1 text-sm font-semibold text-accent">
              {t('story.search.error')}
            </p>
          ) : null}
          {search.status === 'ready' && results.length === 0 ? (
            <div className="card flex flex-col items-center gap-4 p-6 text-center">
              <p className="text-ink">{t('story.search.none')}</p>
              <button type="button" className="btn-soft" onClick={clearSearch}>
                {t('story.search.clear')}
              </button>
            </div>
          ) : null}
          {search.status === 'error'
            ? null
            : results.map((entry) => (
                <EntryRow key={entryKey(entry)} entry={entry} thumbs={thumbs} />
              ))}
          {search.more ? (
            <p className="px-1 text-sm text-muted">
              {t('story.search.more', { count: results.length })}
            </p>
          ) : null}
        </section>
      ) : null}
      {!searching && chapters.length === 0 && story.beforeEntries.length === 0 ? (
        <p className="text-muted">{t('story.empty')}</p>
      ) : null}
      {/* Kept mounted while a search shows instead, so its scroll and covers stay. */}
      <ol hidden={searching} className="relative flex flex-col gap-6 border-l-2 border-line pl-5">
        {chapters.map(({ chapter, endsOn, isCurrent, entries }, index) => {
          const name = chapterName(chapter);
          return (
            <li key={chapter.id} className="relative">
              <span
                className={`absolute top-4 -left-[1.95rem] h-4 w-4 rounded-full border-2 border-accent ${isCurrent ? 'bg-accent' : 'bg-white'}`}
                aria-hidden="true"
              />
              <FadeIn delay={Math.min(index, 4) * 0.05}>
                <div
                  className={`card flex items-start gap-3 px-5 py-4 ${isCurrent ? 'ring-2 ring-accent/60' : ''}`}
                >
                  <Link
                    to={`/story/chapters/${chapter.id}`}
                    aria-label={t('web.story.editChapter', { name })}
                    className="min-w-0 flex-1 rounded-xl focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <span className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-2xl font-semibold text-ink">{name}</h2>
                      {isCurrent ? (
                        <span className="rounded-full bg-accent px-3 py-0.5 text-xs font-semibold text-white">
                          {t('story.now')}
                        </span>
                      ) : null}
                    </span>
                    <span className="block text-sm text-muted">
                      {endsOn
                        ? t('story.range', { from: date(chapter.startedOn), to: date(endsOn) })
                        : t('story.since', { date: date(chapter.startedOn) })}
                    </span>
                  </Link>
                  <div className="flex shrink-0 gap-2">
                    <AddHere
                      to={`/milestones/new?date=${chapter.startedOn}`}
                      label={t('story.addMilestoneHere')}
                      icon="star"
                    />
                    <AddHere
                      to={`/moments/new?date=${chapter.startedOn}`}
                      label={t('story.addMomentHere')}
                      icon="heart"
                    />
                  </div>
                </div>
                <div className="mt-3 flex flex-col gap-2.5">
                  {entries.length === 0 ? (
                    <p className="px-1 text-sm text-muted">{t('story.emptyChapter')}</p>
                  ) : null}
                  {entries.map((entry) => (
                    <EntryRow key={entryKey(entry)} entry={entry} thumbs={thumbs} />
                  ))}
                </div>
              </FadeIn>
            </li>
          );
        })}
        {story.beforeEntries.length > 0 ? (
          <li className="relative">
            <span
              className="absolute top-1 -left-[1.95rem] h-4 w-4 rounded-full border-2 border-muted bg-white"
              aria-hidden="true"
            />
            {chapters.length > 0 ? (
              <h2 className="text-sm font-semibold text-muted">{t('story.before')}</h2>
            ) : null}
            <div className="mt-3 flex flex-col gap-2.5">
              {story.beforeEntries.map((entry) => (
                <EntryRow key={entryKey(entry)} entry={entry} thumbs={thumbs} />
              ))}
            </div>
          </li>
        ) : null}
      </ol>
    </div>
  );
}
