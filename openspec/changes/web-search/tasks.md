# Tasks

## 1. Search module

- [x] 1.1 `apps/web/src/story/search.ts`: port `searchStory`, `useStorySearch` (300 ms debounce, older answers ignored, previous results kept while loading), `StoryFilters`, `NO_FILTERS`, `activeFilterCount` and `SEARCH_RESULT_LIMIT` from the Expo app, on the web Supabase client.
- [x] 1.2 Unit tests (vitest) for 1.1: RPC arguments (empty text and unset filters left out, trimmed text, chapter range with and without an end), 101 rows give 100 hits and `more`, idle with no text and no filter, error status, a late answer for an older search ignored.

## 2. Components

- [x] 2.1 Move the timeline's `EntryRow` and `Cover` out of `StoryPage.tsx` into `apps/web/src/story/EntryRow.tsx`, unchanged, so the timeline and the results share it.
- [x] 2.2 `SearchBar.tsx`: labelled search field with a clear-text button, "Filters" button with the count, and removable chips for period, chapter, type and "with photos" (existing `story.search.*` texts).
- [x] 2.3 `FiltersPanel.tsx`: modal dialog (portal, focus trap, Esc and backdrop close without applying, focus back to "Filters") editing a draft: period with `DateField`s and "Clear dates", chapter (any, or the couple's chapters newest first), type with `KindChips`, "With photos" `Switch`, "Apply" (refuses an end before the start with `moments.errors.invalidPeriod` and stays open) and "Clear filters".

## 3. Story page

- [x] 3.1 Story page: the bar under the title; while searching, hide the timeline (kept mounted) and show the result count, the rows in the server's order, the "more" notice, "nothing found" with "Clear search", or the error, with a polite live status. A milestone's translated kind name is matched through `matchingMilestoneKinds`, and a chapter filter is sent as its start and last day.
- [x] 3.2 Keep the text and filters in the Story history entry (`location.state`, written with `replace`), never in the address; going to an entry and back (app button or browser) restores them, and a new visit from the tab bar starts empty.
- [x] 3.3 Verify in the browser as a local member with test entries: typing, accents and a typo, translated milestone kind in pt-BR, period + type, chapter, "with photos", removing a chip, invalid period, Esc without applying, nothing found, clearing back to the timeline, open a result and come back with the browser, the address without the search, keyboard only and a screen reader name for every control. Then remove the test entries.
- [x] 3.4 Access check (local): calling `search_story` for another couple, as a former partner and without a session returns no entry (the existing pgTAP `story_search.test.sql` passes; probe the web client call as a non-member).

## 4. Checks and release

- [x] 4.1 Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check`, `pnpm --filter web build`, `pnpm supabase test db` and `node scripts/check-secrets.mjs --all`, and confirm they pass.
- [ ] 4.2 With the user's approval: commit and push to `main` and verify the Cloudflare Pages deploy. The user searches their real story on the web (text, a filter, open and come back).
