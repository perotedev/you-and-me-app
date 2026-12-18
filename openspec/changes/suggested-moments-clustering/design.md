# Design

## Context

The quick add (`apps/app/src/app/(app)/add.tsx`) works in these steps:
1. It picks up to `MAX_PHOTOS_PER_UPLOAD` (20) photos through `usePhotoUploads.pick`.
2. It prepares them one at a time on the device.
3. It shows a destination choice built by `suggestDestinations` in
   `packages/shared/src/story/suggest.ts`.
4. It uploads every photo to one `PhotoTarget`.

`pickPhotos` reads `exifTakenAt` and drops the rest of the EXIF. The media-upload Edge
Function and its Zod schemas accept at most 20 files per reservation and per completion.

Every photo belongs to a moment or a milestone (a check on `media`), so the app has no
"loose" photos to group. The grouping therefore happens in the quick add, before
anything is stored.

## Goals / Non-Goals

**Goals:**
- Split up to 100 picked photos into suggested moments by day and place, on the device.
- Review the groups, then create the moments and upload each group to its destination.
- Keep the location on the device only.

**Non-Goals:**
- AI, place names or reverse geocoding.
- Milestones as group destinations, except an existing one offered as a match.
- Grouping already stored photos.
- Any database, RLS or Edge Function change.

## Decisions

### 1. Pure grouping in `packages/shared`

A new `packages/shared/src/story/groupPhotos.ts` exports
`groupPhotos(photos: { key, takenAt, location }[]): PhotoGroup[]`.
- `PhotoGroup` is `{ id, keys, firstDay, lastDay }`; `firstDay` and `lastDay` are null for
  the "No date" group.
- Dated photos are sorted by `takenAt`, then by key for ties. A new group starts when the
  local day changes. Within a day, a new group starts when the photo has a location and its
  haversine distance to the group's last located photo is more than
  `SPLIT_DISTANCE_KM = 50`.
- Undated photos go into one last group.
- It also exports `joinWithPrevious(groups, id)`, which merges the photos and makes the
  period run from the earliest to the latest day.
- Unit tests cover the spec scenarios, midnight in the device time zone, ties, and a
  single group.

Alternative considered: joining consecutive days automatically (for trips). Without a
home location, the app cannot tell a trip from daily photos at home, so a week at home
would become one moment. One group per day, plus "join with previous", is predictable.
The member joins a trip in a few taps.

### 2. Location read on the device, kept in memory only

A new `exifLocation(exif)` in `packages/shared/src/media/exif.ts` returns
`{ latitude, longitude } | null`. It reads:
- iOS: the `{GPS}` dictionary, with `Latitude`, `LatitudeRef`, `Longitude` and
  `LongitudeRef`;
- Android: `GPSLatitude`, `GPSLatitudeRef`, `GPSLongitude` and `GPSLongitudeRef`, as
  numbers or as rational strings such as `"22/1,54/1,3000/100"`.

It returns null for missing or invalid values and for (0, 0).

`PickedPhoto` and `UploadItem` gain `takenAt` and `location`, both known at pick time, so
groups can be shown while the photos are still being prepared. `UploadFileInfo` does not
change: the location is never part of a request. Stored files are re-encoded without EXIF,
as before.

Android's system photo picker may redact the GPS position. If so, `exifLocation` returns
null and grouping falls back to days only. This is checked on a phone in task 5.2. Asking
for `ACCESS_MEDIA_LOCATION` would need a development build and is out of scope.

### 3. Up to 100 photos, requests in batches of 20

A new shared constant is `QUICK_ADD_MAX_PHOTOS = 100`. The moment and milestone screens
keep `MAX_PHOTOS_PER_UPLOAD = 20`, which stays the server's limit per request.

`usePhotoUploads.upload` splits the reservation (`createUploadSessions`) and the
completion (`complete`) into chunks of `MAX_PHOTOS_PER_UPLOAD`. Photos are still prepared
one at a time; while they prepare, the screen shows "Preparing 23 of 100".

### 4. Uploading to several destinations

`usePhotoUploads.upload(destination, keys?)` gets an optional list of item keys; without
it, every item is uploaded as today. The review uploads group by group, each to its own
target.

The review keeps, per group:
- its destination: `{ kind: 'new', title }` or an existing `PhotoTarget`;
- once created, the new moment's id (`createdId`).

A retry reuses `createdId` and each item's saved session, so no moment is created twice
and only failed photos are sent again.

### 5. Room check before creating anything

Before saving, when the couple's storage is Supabase, the app:
1. reads `media_usage` (the RPC already used by `StorageSummary`);
2. compares the space left (`SUPABASE_STORAGE_QUOTA_BYTES` minus the space used) with the
   sum of `byteSize + thumbByteSize` of the kept photos.

When the photos do not fit, it shows `media.errors.quotaExceeded` and creates nothing.
The server keeps enforcing the quota per reservation; a race with the partner uploading
at the same time ends as a failed group that can be retried after freeing space. In Drive
mode the check is skipped, as for other uploads.

The small `fetchUsage` in `StorageSummary.tsx` moves to `media/storage.ts`, or a sibling
file, so both can use it.

### 6. Screen structure

`add.tsx` is already 448 lines, so the review goes into a new component,
`apps/app/src/photos/SuggestedMoments.tsx` (or `quickAdd/`). It receives the groups, the
upload hook, the story entries and callbacks.

`add.tsx` gains:
- a `'split'` step;
- the "Split into N moments" button at the top of the choose step, shown when
  `groupPhotos` returns more than one group.

Per group, the review shows:
- a strip of up to 6 thumbnails with a "+N" tile, using the existing preview URIs and the
  skeleton while a photo prepares;
- the day or period, formatted with `formatDate`;
- the photo count;
- a title field;
- a destination toggle when `suggestDestinations(groupDays, ...)` returns a match;
- "Join with previous" (not on the first group) and "Leave out".

On success the screen calls `router.replace(STORY)`.

The new moment is built from `emptyMoment(locale, firstDay ?? localToday())`, plus the
title and `endedOn = lastDay` when it differs from `firstDay`, then validated by the
existing moment schema.

### 7. Translations

New keys under `quickAdd.split.*` in en, pt-BR and es:
- the "Split into N moments" button, with plural forms;
- the review title;
- the photo count;
- "No date";
- "Join with previous" and "Leave out";
- the destination labels;
- the save button, with plural forms;
- "Preparing X of Y".

The catalog parity test covers them.

## Data model

No change: no table, column, index, function or RLS policy is added or altered.

## Risks / Trade-offs

- **The GPS position may be missing on Android or on web.** The web picker has no EXIF.
  Grouping then uses days only, which still meets the date part of the request.
- **Memory with 100 prepared photos.** Each is about 0.5 MB plus a thumbnail and is
  prepared one at a time. Checked on a phone with about 80 photos.
- **Time.** Preparing 100 photos can take a minute or more. The progress text shows it,
  and the split can be reviewed meanwhile, but saving waits for preparation.
- **Partial results.** If the member leaves during the upload, the moments already
  created stay, with the photos already stored. This matches the quick add's existing
  "created entry is kept" rule.
