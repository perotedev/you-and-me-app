# Design: web-search

## Context

- `search_story(target_couple, query, milestone_kinds, from_on, to_on, chapter_from,
  chapter_to, entry_type, with_photos)` exists since change 10 (migration
  `20261218100000_story_search.sql`, pgTAP `story_search.test.sql`). It is `security
  invoker`, so RLS limits it to the caller's couple, and it returns up to 101 rows
  `(kind, id)` ranked by match, then newest first.
- The Expo app calls it from `apps/app/src/story/search.ts` (`searchStory`,
  `useStorySearch` with a 300 ms debounce, `StoryFilters`, `activeFilterCount`) and
  renders `SearchBar` / filters sheet from `SearchControls.tsx`.
- `packages/shared` already has `matchingMilestoneKinds`, `MILESTONE_KINDS`,
  `milestoneKindKey`, `buildStory` (chapters with `endsOn`) and every `story.search.*`
  text in en, pt-BR and es.
- The web Story page (`apps/web/src/pages/StoryPage.tsx`) builds the timeline from
  `useCoupleData()` (all moments and milestones already loaded) and renders rows with a
  local `EntryRow` and one `useSignedUrls` call for the cover thumbnails.
- The web uses React Router; the "back" button of `Screen` calls history back when there
  is history. The Expo app is being retired, so web code does not need to be shared with
  it.

## Goals / Non-Goals

**Goals:**
- The same search behavior as the app, on the web Story tab, with keyboard and screen
  reader support.
- Coming back from an entry restores the same search without putting it in the address.

**Non-Goals:**
- Changing `search_story`, adding a migration, or moving the Expo search code.
- Searching data not already loaded by `useCoupleData()`.

## Decisions

1. **Port the search module to `apps/web/src/story/search.ts`.** Copy `searchStory`,
   `useStorySearch`, `StoryFilters`, `NO_FILTERS`, `activeFilterCount` and
   `SEARCH_RESULT_LIMIT` from the Expo file, using the web Supabase client. Unit tests
   (vitest) cover the RPC arguments (empty text and unset filters are left out, chapter
   range), the 100/101 limit, debounce and "a late answer for an older search is
   ignored". *Alternative:* move the pure parts to `packages/shared`; rejected because the
   Expo app is about to be retired and the hook depends on each app's client.

2. **Results come from the loaded data.** Hits `(kind, id)` are mapped to the moments
   and milestones from `useCoupleData()`, in the server's order; a hit not loaded yet is
   skipped until the next reload, as in the app. The cover thumbnails are the ones the
   timeline already requests, so results add no signed-URL requests.

3. **Search state in the history entry, not the address.** The text and filters live in
   React state initialised from `location.state`, and each change is written back with
   `navigate('.', { replace: true, state })` (debounced together with the search). Going
   to an entry pushes a new entry; going back restores the Story entry with its state, so
   the field, the chips and the results come back. A reload of the Story tab also keeps
   it (history state survives reloads); a new visit from the tab bar starts empty.
   *Alternative:* query string (`?q=`) — rejected so search text never reaches hosting
   logs or shared links.

4. **Components.** `apps/web/src/story/SearchBar.tsx`: a `type="search"` field with
   label `story.search.label`, a clear-text button, the "Filters" button with
   `story.search.filtersCount`, and the chips row (`chipRange`/`chipFrom`/`chipTo`,
   chapter name, type, `withPhotos`, each with `removeFilter`). `FiltersPanel.tsx`: a
   modal dialog built like `ConfirmDialog` (portal, focus trap, Esc and backdrop close
   without applying, focus back to the "Filters" button), editing a draft copy of the
   filters; it reuses `DateField`, `KindChips` and `Switch` from
   `components/form/fields.tsx`. Applying validates the period with the existing
   `moments.errors.invalidPeriod` message.

5. **Story page.** The bar sits under the title. While searching, the timeline `<ol>` is
   hidden (kept mounted so scrolling and cover requests stay) and a results section shows
   the count (`story.search.results`), the rows (the existing `EntryRow`), the "more"
   notice, "nothing found" with a "Clear search" button, or the error. A results status
   line uses `aria-live="polite"`. Rows reuse the timeline's `EntryRow`, moved into its
   own file so both lists use it.

6. **No new texts expected.** Every label exists under `story.search.*`; a close label
   for the panel reuses an existing "Close" key. If one turns out to be missing it is
   added to en, pt-BR and es.

## Risks / Trade-offs

- **Hits not in the loaded data** (an entry created on the other device after load) are
  skipped until the next reload, so the count can be lower than the server's; same as
  the app, accepted.
- **History state is per tab:** opening the Story in a new tab starts with no search.
  Accepted; it is what keeps the address clean.
- **One request per pause in typing:** cheap (indexed function on one couple's rows);
  the debounce and "ignore older answers" keep the list stable.
