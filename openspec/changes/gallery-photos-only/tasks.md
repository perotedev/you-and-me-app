# Tasks

## 1. Gallery tab

- [x] 1.1 `StorageSummary` in `media/` with the storage label and the used-of-quota line, shown under the Gallery title; the switch is removed (design decision 1); verify with `pnpm typecheck` and `pnpm lint`
- [x] 1.2 Delete `MomentsList`, `galleryView` and their exports, and the translation keys only they used, after a grep shows no other use (design decision 2); `pnpm test` passes the catalog parity test

## 2. Routes

- [x] 2.1 `/moments`, Home's "See all" and the moment screens' "Back" fallback lead to the Story tab (design decision 3); verify on web: "See all" opens Story, `/moments` opens Story, and a reloaded moment's "Back" opens Story

## 3. Gallery order

- [x] 3.1 Migration recreating `gallery_page` with the entry-date order, the `before_on` cursor and `sort_on`, and dropping `media_couple_gallery` (design decision 4); idempotent: apply locally and rerun it
- [x] 3.2 Regenerate database types with `pnpm db:types`
- [x] 3.3 pgTAP: order by entry date with a photo added later to an older moment, ties by date taken then upload, paging with the new cursor, another couple and a former partner get nothing, anon cannot execute; `pnpm supabase test db` passes
- [x] 3.4 App: `fetchGalleryPage` passes the new cursor and month headings use `sort_on`; verify on web that a photo added today to "Dinner in June" shows under June 2024 in date order, also across pages with a temporarily lower page size
- [x] 3.5 With the user's approval, push the migration to the cloud and check with read-only queries the new function signature, its grants and that the old one is gone

## 4. Verification

- [x] 4.1 Verify on web as Bruna: the Gallery has no switch, shows the storage summary and the photos; as Cid, only his own photos and usage; run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check` and the secret scan
- [x] 4.2 Walk through on a phone in Expo Go: the Gallery tab, "See all" on Home, and the storage summary
