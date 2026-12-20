# Tasks

## 1. Upload pipeline

- [x] 1.1 `media/preparePhoto.ts`: date and GPS with `exifr` (the GPS stays in memory only), upright decode with `createImageBitmap` (falling back to `<img>`), canvas JPEG 2048 px / 0.8 and thumbnail 400 px / 0.7, the size check, one photo at a time. Unit-test the date parsing; verify in the browser that a 4000 × 3000 photo gives 2048 × 1536 and that the output has no EXIF (`exifr` returns nothing for it).
- [x] 1.2 `media/upload.ts` and `media/storage.ts`: `invoke` with `mediaErrorKey`, XHR `PUT` with progress to a Supabase signed upload or a Drive session URL, `media-upload`, `media-complete`, `media-remove`, and `hasRoomFor`. Unit-test the error mapping with a mocked client.
- [x] 1.3 `media/usePhotoUploads.ts`: the app's state machine, batches of 20, a retry that reuses the reserved slot, and a new slot after `media-complete` rejects a photo. Unit-test with a mocked provider: one failed transfer, then a retry that sends only that photo.

## 2. Adding photos to entries

- [x] 2.1 `PhotoUploadList` (previews, progress, remove before sending, error, "Try again") and an "Add photo" button on a hidden file input (limit 20, keep the first 20). Verify by keyboard and with screen-reader labels.
- [x] 2.2 New moment form: a Photos section; save creates the moment, then uploads; on success it opens the moment, otherwise it offers "Try again" and "Open moment". Verify with Bia locally: 3 photos, then one photo failing (offline in DevTools) and its retry.
- [x] 2.3 Moment and milestone screens: "Add photo" starts the upload, the list shows under the thumbnails, and `reload()` runs after. Verify that the Home, the Story and the Gallery show the new photos without a page reload.
- [x] 2.4 Quota: with local data close to 50 MB, verify that a set that does not fit is refused before any `PUT`, with the "storage full" message.

## 3. Quick add

- [x] 3.1 `/add` route with Back, and a "+" on the Home and the Gallery. The Gallery screen's title is "Photos", like its tab, and its empty text points to the "+" instead of the retired app. The file chooser opens first (up to 100 photos); cancelling or removing every photo closes it. Verify cancelling in desktop Chrome.
- [x] 3.2 Choose step: same-day suggestions, other entry by name, new moment and new milestone dated by the earliest photo; when the photos are stored, the entry opens. Verify adding to an existing moment and creating a new one.
- [x] 3.3 Split step ported from `SuggestedMoments.tsx`: groups, title, join with the previous group, remove a photo, the room check before anything is created, then group by group, oldest first, and resume after a failure. Verify with photos from two days, then a join.

## 4. Deleting photos and the profile photo

- [x] 4.1 Viewer `onDelete`: a trash button, `ConfirmDialog`, `media-remove`, `reload()`, then the next photo or close. Turn it on for the entry screens and the Gallery. Verify delete, cancel, and the last photo of an entry.
- [x] 4.2 Profile photo in Settings: add or change (centre square at 512 × 512, JPEG 0.85, avatar bucket, `avatar_path`, the previous file deleted), remove after confirming, and the auth profile reloaded. Verify that the Home updates and that a write into the partner's folder is refused.
- [x] 4.3 Remove `PhotoCheck`, its Settings entry and the `web.photos.*` keys, and drop the profile photo from the `web.settings.inApp.items` list ("Coming soon to the web"). Add the new `web.*` keys in en, pt-BR and es, reusing the app's `media.*`, `quickAdd.*`, `moments.*` and `profile.*` keys; verify `pnpm lint` and the shared catalog tests.
- [x] 4.4 Profile photo crop step: a pure `profile/crop.ts` (start on the centre square, pan, zoom 1–4×, the square kept inside the image, result as fractions) with unit tests, and a crop dialog (round guide, drag, pinch, wheel, slider, arrow keys, Esc cancels, focus kept inside) shown before saving; `prepareProfilePhoto` draws the chosen square. New `web.profile.crop.*` keys in en, pt-BR and es. Verify in the browser that the saved photo is the framed square and that cancelling keeps the current photo.

## 5. Access checks

- [x] 5.1 Verify locally that a signed-in member of another couple (Cid) gets an error from `media-upload` for Bia's moment and that `media-remove` removes nothing of hers, with no slot reserved and nothing deleted; and that a former partner's upload is refused with the "no longer in this space" message and their delete with the generic error (`deletePhoto` fails when the function removed nothing).

## 6. Checks and release

- [x] 6.1 Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check`, `pnpm --filter web build` and `node scripts/check-secrets.mjs --all`, and confirm they pass.
- [x] 6.2 With the user's approval, commit and push; verify the Cloudflare Pages deploy serves the new build. Then the couple tries the following on their phones: photos from the gallery and the camera, the quick add with a split, a Drive upload, deleting a photo and the profile photo with its crop step (drag and pinch).

## Workflow follow-up

- Archive this change after the couple's check, then propose change 3 (search and filters).
