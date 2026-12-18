# Tasks

## 1. Grouping logic (shared)

- [x] 1.1 `exifLocation` in `packages/shared/src/media/exif.ts` (design decision 2), with unit tests for the iOS `{GPS}` form, the Android number and rational-string forms, S/W references, missing values and (0, 0)
- [x] 1.2 `groupPhotos`, `joinWithPrevious` and `SPLIT_DISTANCE_KM` in `packages/shared/src/story/groupPhotos.ts` (design decision 1), with unit tests for every grouping scenario in the spec, midnight in the device time zone, ties and a single group; `pnpm test` passes
- [x] 1.3 `QUICK_ADD_MAX_PHOTOS = 100` in the shared media constants, exported; `MAX_PHOTOS_PER_UPLOAD` stays 20

## 2. Picking and uploading

- [x] 2.1 `pickPhotos` keeps `location` next to `takenAt`, and `UploadItem` exposes both from pick time (design decision 2); check that `UploadFileInfo` and the upload requests are unchanged; `pnpm typecheck`
- [x] 2.2 `usePhotoUploads.upload(destination, keys?)` uploads only the given items, and sends reservations and completions in chunks of 20 (design decisions 3 and 4); unit test the chunking helper (in `packages/shared`, since the app has no test runner) with 45 items
- [x] 2.3 Move `fetchUsage` out of `StorageSummary` so the quick add can reuse it (design decision 5); the Gallery storage summary still shows the space used

## 3. Quick add

- [x] 3.1 The quick add picks up to `QUICK_ADD_MAX_PHOTOS` and shows "Preparing X of Y" while photos prepare
- [x] 3.2 The "Split into N moments" choice at the top of the destination step when there is more than one group (design decision 6)
- [x] 3.3 The review component: per-group thumbnails with "+N" and skeletons, day or period, count, title, existing-entry toggle, "Join with previous", "Leave out", and back to the destination choice; save disabled when every group is left out
- [x] 3.4 Saving: title validation per group, the room check, creating moments and uploading group by group, retry without creating moments twice, then open the Story tab (design decisions 4 and 5)
- [x] 3.5 New `quickAdd.split.*` keys in en, pt-BR and es, with plurals (design decision 7); the catalog parity test passes

## 4. Access checks

- [x] 4.1 Confirm the existing pgTAP and function tests cover the spec's access scenarios (another couple's moment, a former partner creating a moment, a signed-out caller), and add any that are missing; `pnpm supabase test db` passes

## 5. Verification

- [x] 5.1 On web, as Bruna, with photos from different days: split, join, leave out, a missing title, an existing moment offered, not enough space (with a temporarily lower quota), and success opening the Story tab; as Cid, only his couple's entries are offered; run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check` and the secret scan
- [x] 5.2 Walk through on a phone in Expo Go: pick about 80 photos from different days and places, check memory and time, whether places split groups (Android may hide GPS), and that a stored photo has no location
