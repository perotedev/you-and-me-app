# Tasks

## 1. Database

- [x] 1.1 Migration: the `unaccent` and `pg_trgm` extensions, the `search_unaccent` and `search_config` helpers, the generated `search_text` and `search_vector` columns with their GIN indexes on `moments` and `milestones`, and `search_story` with its grants (design decisions 1 to 3); idempotent: apply locally and rerun it
- [x] 1.2 Regenerate database types with `pnpm db:types`
- [x] 1.3 pgTAP for `search_story`: accents and case, word forms in pt-BR, the typo "casamneto", an unrelated word not matching, place and note, milestone kinds, period overlap, chapter range, type, with photos, ordering with and without text, the 101-row cap, another couple, a former partner, and anon cannot execute; `pnpm supabase test db` passes

## 2. Shared

- [x] 2.1 `matchingMilestoneKinds(query, nameOf)` with unit tests (design decision 4); `pnpm test` passes

## 3. App

- [x] 3.1 Move the timeline's moment and milestone rows into `story/EntryRow.tsx`, with no visible change to the timeline (design decision 5); verify on web
- [x] 3.2 `story/search.ts`: `searchStory` and `useStorySearch`, with a 300 ms debounce, out-of-order responses ignored, chapter turned into a date range, and results mapped to loaded entries
- [x] 3.3 Story tab: the search field, the results list in place of the timeline, the empty state with "Clear", and the hint when there are more than 100 results
- [x] 3.4 Filters dialog and chips: period with validation, chapter, type, with photos, apply and clear (design decision 6)
- [x] 3.5 New `story.search.*` keys in en, pt-BR and es; the catalog parity test passes

## 4. Cloud

- [x] 4.1 With the user's approval, push the migration to the cloud and check with read-only queries the extensions, the new columns and indexes, and the grants of `search_story`

## 5. Verification

- [x] 5.1 On web, as Bruna: accents, a typo, a word form, a milestone by its pt-BR kind name, each filter alone and combined, opening a result and coming back, and clearing back to the timeline; as Cid, no entry of Bruna's couple appears; run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check` and the secret scan
- [ ] 5.2 Walk through on a phone in Expo Go: typing, the filters dialog with the date fields, and opening a result (added to the list of pending phone checks)
