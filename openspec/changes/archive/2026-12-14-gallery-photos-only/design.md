# Design

## Context

The Gallery tab (`app/(app)/(tabs)/gallery.tsx`) renders a "Photos | Moments" switch kept
in `photos/galleryView.ts`, with `GalleryPhotos` and `MomentsList`. `MomentsList` is the
only place showing the storage summary (`useStorageLabel` plus `fetchUsage` through
`useMoments`). `/moments` (`app/(app)/moments/index.tsx`) redirects to the Gallery on
"Moments"; Home's "See all" and `backToMoments`' fallback use that route.

## Goals / Non-Goals

**Goals:**
- Remove the switch and every file or key only the "Moments" view used.
- Keep the storage summary visible, now on the Gallery tab.

**Non-Goals:**
- No change to `GalleryPhotos`, the viewer or the Story tab.

## Decisions

1. **Storage summary.** A small `StorageSummary` component in `media/` (storage label and
   "used of quota" line, loading usage with `fetchUsage` on focus) is shown under the
   Gallery title. Alternative: keep it inside `GalleryPhotos`; rejected so the photos
   grid stays only about photos.
2. **Deleted code.** `moments/MomentsList.tsx`, `photos/galleryView.ts` and their exports.
   `useMoments` stays (Home uses it) but no longer needs the usage; it is trimmed only if
   nothing else reads it. Translation keys used only by the removed view
   (`gallery.photos`, `gallery.moments`, `nav.moments` and any `moments.*` key left
   unused) are deleted from en, pt-BR and es.
3. **Routes.** `/moments` redirects to the Story tab (`STORY`). `MOMENTS` and
   `backToMoments`' fallback point at `STORY`, so Home's "See all" opens the Story tab and
   a moment reloaded on web goes back to it.

4. **Gallery order.** A migration drops `gallery_page(uuid, timestamptz, uuid, int)` and
   creates `gallery_page(target_couple uuid, before_on date, before_at timestamptz,
   before_id uuid, page_size int)`:
   - `sort_on date = coalesce(moment.happened_on, milestone.happened_on,
     media.created_at::date)`: the entry's (start) date, else the upload day.
   - `sort_at timestamptz = coalesce(media.taken_at, media.created_at)`: the tie-break
     inside a date.
   - Order and keyset: `(sort_on, sort_at, id) desc`, with
     `(sort_on, sort_at, id) < (before_on, before_at, before_id)` for later pages.
   - It returns `sort_on` too; the app groups months by it and passes the last row's
     `sort_on`, `sort_at` and `id` as the cursor.
   - Still `language sql stable security invoker`, revoked from public/anon and granted to
     authenticated, so RLS applies as before.
   - The index `media_couple_gallery (couple_id, coalesce(taken_at, created_at) desc, id
     desc)` no longer matches the order and is dropped; `media(couple_id)` filtering plus
     the joins are enough for a couple's photo count.

Data model: no table, column or RLS policy changes; the only changes are the function
above and the dropped index.

## Risks / Trade-offs

- [The new order sorts in memory instead of reading an index] → A couple has at most a
  few thousand photos; pages of 60 stay fast. Add an index on a stored sort date if not.
- [App and database out of step after the signature change] → Push the migration and
  ship the app together, as in gallery-and-quick-add.

- [A key deleted while still used] → `pnpm typecheck` catches typed keys; a grep for each
  deleted key before removing it covers the rest.
