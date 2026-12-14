# Proposal

## Why

The Story tab already lists every moment and milestone in the couple's timeline, so the
Gallery tab's "Photos | Moments" switch repeats it. A Gallery with only the couple's
photos is simpler to use and to keep consistent.

## What Changes

- The Gallery tab opens straight on the couple's photos; the "Photos | Moments" switch
  and the moments list screen are removed, with the code only they used.
- The storage summary (space used of the quota, or that photos are kept in the connected
  Google Drive), shown until now above the moments list, moves under the Gallery title.
- Home's "See all" next to the latest moments opens the Story tab.
- Old links to `/moments` open the Story tab, and "Back" from a moment opened directly
  (web reload) falls back to the Story tab.
- The gallery orders photos by the date of their moment or milestone (start date of a
  multi-day moment), newest first, and groups months by that date; the upload date is
  used only when there is no such date. Until now it used the date taken, else the upload
  date, so photos added later to an old moment showed up as new.
- Stale spec wording that still names a "Moments tab" or "moments list" is updated.
- Phase: follow-up to gallery-and-quick-add, before change 8 (ai-media-analysis).
- Out of scope: any change to the Story tab or the photo viewer.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `couple-gallery`: the Gallery tab has only photos, with the storage summary, ordered by
  the date of their moment or milestone.
- `couple-moments`: moments are listed in the Story tab's timeline and reached from Home.
- `moment-photos`: the storage summary is shown on the Gallery tab.
- `app-navigation`: no "Moments" view in the Gallery; "Back" and "+" scenarios updated.
- `app-settings`: the "Leaving the Settings tab" scenario names the Gallery tab.
- `couple-timeline`: the partner scenario no longer names a Moments tab.

## Impact

- App: the Gallery tab screen, the moments list and gallery-view store (deleted), the
  `/moments` route, Home's "See all", the moment screens' "Back" fallback; translation
  keys used only by the removed screen are deleted from en, pt-BR and es.
- Database: a migration recreates `gallery_page` with the new order and page key (new
  signature) and drops the `media_couple_gallery` index; no table, column or RLS change,
  and the function still runs as the caller. It must reach the cloud with the app.
- Cost: slightly less, since the Gallery no longer loads the moments list; storage usage
  is still one small query.
- Privacy: unchanged.
