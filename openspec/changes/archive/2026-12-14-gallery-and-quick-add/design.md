# Design: gallery-and-quick-add

## Context

- **Photos today:**
  - `public.media` rows belong to a moment: `moment_id uuid not null`, cascade.
  - Rows are written only by the `media-upload` function, through the service-role
    `reserve_media(target_moment, uploader, files, quota)`, and by `media-complete`.
  - Members read rows with `status = 'ready'` through the `media_select_member` policy,
    by `couple_id`.
  - `media-complete`, `media-remove`, `media-view-links` and `media-file` work by photo
    id and couple, never by moment.
- **App:**
  - `usePhotoUploads` holds picked photos for one screen: picking, preparing on the
    device, and `upload(momentId)` with progress and retry.
  - `PhotoGrid`, `PhotoGallery` (the full-screen viewer, given a `photos` list),
    `RemotePhoto` and `usePhotoUrls` (signed links, one request per list) live in
    `@/moments`.
  - `deleteMoment` removes the Supabase files, then deletes the row.
- **Story:**
  - `buildStory` places an entry in the last chapter started on or before its date.
  - A milestone opens its form at `/story/milestone?id=`.
  - The Moments tab is `(tabs)/moments.tsx`, and the Home FAB pushes `/moments/new`.

## Goals / Non-Goals

**Goals:**
- One photo pipeline for moments and milestones: the same upload, quota, Drive, viewer
  and deletion code, parameterized by the target.
- A quick add that keeps the picked photos in one screen's state from picking to upload.
- A gallery that pages through photos, built from data the app already reads.

**Non-Goals:**
- Server-side search.
- Moving photos between entries.
- Selecting several photos in the gallery.
- Changing the Drive folder layout (still one folder per couple).

## Decisions

### 1. One media table, two owners

```sql
alter table public.media alter column moment_id drop not null;
alter table public.media add column if not exists milestone_id uuid
  references public.milestones (id) on delete cascade;
alter table public.media drop constraint if exists media_one_owner;
alter table public.media add constraint media_one_owner
  check (num_nonnulls(moment_id, milestone_id) = 1);
create index if not exists media_milestone on public.media (milestone_id, created_at);
create index if not exists media_couple_gallery
  on public.media (couple_id, (coalesce(taken_at, created_at)) desc, id);
```

- RLS is unchanged: `media_select_member` and `media_delete_member` already filter by
  `couple_id`.
- New read function `gallery_page(target_couple uuid, before_at timestamptz, before_id
  uuid, page_size int)`, `security invoker`, granted to `authenticated` only. It returns
  the ready photos of the couple with their entry (moment or milestone id, name fields
  and dates), newest first by `coalesce(taken_at, created_at)` then `id`, at most 100
  rows. Because it runs as the caller, RLS hides other couples' rows.
- `reserve_media` is replaced. The new signature is
  `reserve_media(target_moment uuid, target_milestone uuid, uploader uuid, files jsonb,
  quota bigint)`:
  - It raises `invalid_target` when not exactly one target is given.
  - It finds the couple through the target's table, then keeps the current membership,
    lock, quota and Drive logic.
  - It writes `moment_id` or `milestone_id`.
  - Execute stays service-role only.
- **Alternative considered:** a separate `milestone_media` table. Rejected because every
  media function, the quota and the purge would need to know both tables.
- **Alternative considered:** a milestone linking a moment. Rejected by the owner.

### 2. Upload request

- `mediaUploadRequestSchema` becomes `{ files } & ({ momentId } | { milestoneId })`, with
  exactly one id (a Zod union with `.strict()` objects).
- `media-upload` reads the target through RLS as the user (`moments` or `milestones`
  `select couple_id`). A missing row returns 403 `not_member`.
- The rest of the function is unchanged. The function's shared copy is regenerated with
  `pnpm functions:shared`.
- `usePhotoUploads.upload(target)` takes `{ momentId } | { milestoneId }`.
  `supabaseStorage` passes it through.

### 3. Milestones with photos

- `fetchStory` selects milestones with `media (...)` using the same columns and mapping
  as moments, ready photos oldest first. `Milestone` gains `photos: MediaItem[]`.
- `deleteMilestone` takes the milestone and removes its Supabase files first, as
  `deleteMoment` does. The row cascade removes the media rows.
- The delete confirmation names the photo count (`deleteBody_one/_other`).
- **New screen `(app)/milestones/[id].tsx`, mirroring the moment screen:**
  - Header with "Back" and "Edit", then name, date, note and chapter.
  - Photos with `PhotoGrid`, "Add photos" (photo source, `usePhotoUploads`,
    `PhotoUploadList`), and the `PhotoGallery` viewer.
  - "Edit" pushes `/story/milestone?id=`. After saving, the form goes back to the
    screen.
- **Timeline milestone row:** the cover comes from `photos[0]` with the same
  `usePhotoUrls` call as moment covers, and there is a photo count. The row pushes
  `/milestones/[id]` instead of the form.
- The photo components move from `@/moments` to a neutral `@/photos` module so stories
  and the gallery do not depend on moments. This is a move without behavior change.

### 4. Quick add: one screen, `/add`

- The FAB on Home and Gallery pushes `/add`, a stack screen without the tab bar. Its
  state is in steps, so the picked photos never cross a route:
  1. **source:** on open, `usePhotoSource` opens the source dialog, and then
     `uploads.pick(20, source)`. Cancelling the dialog, or picking nothing, calls
     `router.back()`.
  2. **destination:**
     - A strip of the picked thumbnails, which can be removed while nothing has
       uploaded.
     - The suggestions, "New moment", "New milestone", and "Another moment or
       milestone".
  3. **pick other:** a search field and a list of every moment and milestone, newest
     first.
  4. **new moment / new milestone:** the moment fields (`MomentFields` and
     `useMomentForm`) or the milestone fields, with the photos attached.
     - Save creates the entry, then calls `uploads.upload(target)`.
  5. **uploading:** `PhotoUploadList` with retry. On success, `router.replace` to the
     entry's screen.
- The milestone fields are extracted from the milestone form into `MilestoneFields`
  and `useMilestoneForm`, the same way `MomentFields` was, so both use them.
- Entries for the destination come from `useStory()`: it already loads moments and
  milestones, which avoids a new query.

### 5. Suggestion by date (shared, tested)

- `suggestDestinations(photoDates, moments, milestones, limit = 3)` lives in
  `packages/shared/src/story/suggest.ts`:
  - `photoDates` are the local `YYYY-MM-DD` days of the photos' `takenAt`, computed on
    the device. Photos without a date are skipped.
  - The score of an entry is how many photo days fall on it: a milestone's day, or a
    moment's `happenedOn..endedOn`.
  - Entries with a score above 0 are kept, sorted by score and then by newest date.
- `earliestPhotoDay(photoDates)` returns the starting date of a new entry, or null for
  today.
- Search uses `matchesName(query, name)`: case and accent insensitive via
  `normalize('NFD')`. It is also shared and tested.

### 6. Gallery tab

- The `(tabs)/moments.tsx` route is renamed to `(tabs)/gallery.tsx`. The tab label is
  `tabs.gallery`, with an icon (`images`), and `/moments` redirects to the tab.
- A segmented switch, "Photos | Moments", is kept in a module-level store
  (`useSyncExternalStore`), so it survives opening an entry but not an app restart.
- **"Moments":** the current list component, moved into `MomentsList`.
- **"Photos":** `fetchGalleryPage(coupleId, before?)`:
  - It reads `media` ready rows of the couple with `moment:moments(id,title,happened_on,
    ended_on)` and `milestone:milestones(id,kind,title,happened_on)`.
  - The order is newest first by `coalesce(taken_at, created_at)`, then `id`, in pages
    of 60. The function `gallery_page(target_couple, before_at, before_id, page_size)`
    is `security invoker`, so RLS applies, and uses keyset paging, so new uploads do
    not shift pages.
  - The month heading uses the same date.
- A `FlatList` with 4 columns (3 under 400 px wide), month headers built in the screen,
  and `onEndReached` loading the next page.
- Thumbnails come from `usePhotoUrls(pageItems, 'thumb')`, one signed-links request per
  page.
- **Viewer:** `PhotoGallery` gets an optional `info(photo)` render prop, which shows the
  where-it-belongs panel:
  - the entry name and date as a link;
  - the chapter, found with `chapterFor(chapters, date)`, a small export from
    `timeline.ts` that reuses the owner rule;
  - the date taken.
  - The gallery passes the loaded pages as `photos`.
  - Deleting removes the item from the pages.

### 7. Translations

New keys in en, pt-BR and es:

- `tabs.gallery`, `gallery.photos`, `gallery.moments`, `gallery.empty`,
  `gallery.takenOn`, `gallery.chapter`, `gallery.before`
- `quickAdd.*`: title, suggestions, newMoment, newMilestone, other, search, noResults,
  close
- `actions.addPhotos`
- `story.milestoneScreen.*` and the milestone delete body with a count

## Risks / Trade-offs

- [Changing `reserve_media`'s signature] → It is called only by `media-upload`. The
  migration and the function deploy happen together. The app request stays compatible.
- [Undated photos] → They are placed by upload time, so a screenshot of an old day
  appears with recent photos. Phone photos almost always have EXIF dates.
- [Many signed links] → One request per page of 60. Links are short-lived, as today.
- [Moving photo components to `@/photos`] → It touches many imports. Typecheck catches
  them, and there is no behavior change.
- [Quick add loses photos if the app is killed before upload] → The same as the
  new-moment form today. Nothing is stored before the upload.

## Migration Plan

1. Apply the migration locally and run pgTAP, then regenerate the types.
2. Push the migration to the cloud and deploy `media-upload` in the same session, with
   approval.
3. Rollback: restoring the moment-only `reserve_media` and `media-upload` stops new
   milestone photos. Existing ones stay valid under the `media_one_owner` check, and the
   app can be rolled back separately.
