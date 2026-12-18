# Proposal

## Why

The quick add puts every picked photo in one place. When a couple picks the photos of a
trip or of a whole month, the photos belong to several moments, and today they must be
added one batch per moment. The app already reads the date each photo was taken, and the
photos also carry where they were taken, so it can suggest how to split them into
moments, without any AI.

## What Changes

- The quick add accepts up to 100 photos at a time, instead of 20. Uploads are still sent
  in batches of 20 behind the scenes. The moment and milestone screens keep their limit of
  20.
- When the picked photos are from different days, or from places far apart on the same
  day, the destination choice offers "Split into N moments".
- Splitting shows the suggested groups for review. Each group shows its photos, its day
  or period and its number of photos. For each group, the member can:
  - give the title of a new moment;
  - choose an existing moment or milestone on the same days instead;
  - join the group with the one before it;
  - leave the group out.
- Saving creates the new moments with the group's date or period and uploads each group's
  photos to its destination. When everything is stored, the Story tab opens.
- The place a photo was taken (its GPS position) is read only on the device to split
  groups. It is never sent, stored or shown, and the place field of a new moment stays
  empty for the couple to fill in.
- Before anything is created, the app checks that the couple's storage has room for all
  the photos.
- Phase: roadmap change 9 (suggested moments), before 10 search-filters-and-fulltext. All
  changes that use AI now run after 12, by the user's choice.
- Out of scope:
  - AI of any kind (titles, captions or tags are change 8);
  - place names (that would need a geocoding service and a new dependency);
  - suggesting milestones from groups;
  - storing the place a photo was taken;
  - grouping photos that are already stored.

## Capabilities

### New Capabilities

- `suggested-moments`: splitting picked photos into suggested moments by date and place,
  reviewing the groups, and creating the moments with their photos.

### Modified Capabilities

- `quick-add-photos`: up to 100 photos per quick add, the location read on the device for
  grouping only, and the "Split into N moments" choice in the destination step.

## Impact

- App:
  - the quick add screen gets a new review step;
  - photo picking keeps the GPS position in memory next to the date taken;
  - the upload hook sends reservations and completions in batches of 20;
  - new pure grouping functions in `packages/shared`, with unit tests;
  - new translation keys in en, pt-BR and es.
- Database and Edge Functions: no change. Moments are created and photos reserved through
  the existing paths, under the existing RLS and quota checks.
- RLS: unchanged. Every write still goes through the member's own session.
- Cost:
  - Storage and bandwidth grow only with what the couple chooses to keep, as before.
  - A 100-photo quick add makes about 5 reservation and 5 completion requests instead of
    1 each.
  - No AI calls.
- Privacy:
  - The GPS position is read only on the device and never leaves it.
  - Stored photos are still re-encoded without EXIF.
- Risk: Android's photo picker may hide the GPS position of photos. When it is missing,
  photos are grouped by day only. This is checked on a phone in the verification tasks.
