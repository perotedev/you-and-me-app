# Design

## Context

- **The web app (`apps/web`) today:**
  - adds, edits and deletes chapters, milestones and moments;
  - shows photos through signed links (`useSignedUrls`, `fullPhotos.ts`) and opens them
    in a full-screen viewer with share and info;
  - cannot add or delete photos;
  - has a temporary Settings section, "Photo check", that reads a picked photo's date and
    location with `exifr`.
- **The Expo app's photo pipeline (`apps/app/src/media`), copied here:**
  - `preparePhoto` resizes each photo with `expo-image-manipulator`;
  - `usePhotoUploads` holds the picked photos and their state:
    `preparing → waiting → uploading → done | failed`;
  - `supabaseStorage` calls the Edge Functions:
    - `media-upload` reserves quota and returns, for each photo, a signed Storage upload
      or a Google Drive resumable session URL, plus a signed thumbnail upload;
    - the files are sent with an XHR `PUT`, so the upload progress shows;
    - `media-complete` checks the files and marks them ready;
    - `media-remove` deletes photos.
- **Quick add and suggested moments in the Expo app:**
  - the quick add is `app/(app)/add.tsx`;
  - the split step is `quickAdd/SuggestedMoments.tsx`;
  - the pure logic lives in `shared`: `groupPhotos`, `joinWithPrevious`,
    `suggestDestinations`, `photoDay`, `earliestPhotoDay`, `chunks`, `exifTakenAt` and
    `mediaErrorKey`.
- **Profile photo in the Expo app (`profile/photo.ts`):**
  - upload to the avatar bucket in the member's own folder;
  - point `profiles.avatar_path` at the new file;
  - delete the previous file.
- **The server already supports browser uploads:**
  - `media-upload` passes the request's `Origin` to Google when it opens a Drive
    session, so a browser can `PUT` to that session;
  - the Functions answer with `Access-Control-Allow-Origin: *`;
  - Supabase Storage signed uploads accept browser `PUT`s.

## Goals / Non-Goals

**Goals:**
- Use the same upload flow, limits, error keys and server functions as the Expo app.
- Prepare photos in the browser with no new dependency.
- Keep the location on the device.
- Make the quick add and the split step behave as in the app.
- Let a member delete a photo from the viewer, and set or remove their own profile photo.

**Non-Goals:**
- A storage usage display, or connecting and disconnecting Google Drive (change 4).
- Videos, cropping or editing photos.
- Uploads that keep going after the page is closed (no background sync).
- Any change to the backend or the data model.

## Decisions

### 1. Picking photos: the native file chooser

A hidden `<input type="file" accept="image/*" multiple>`, opened from a button.

- **On phones:** the system chooser already offers the gallery, the camera and files, so
  the app's "gallery or camera" dialog is not needed.
- **The 20-photo limit:** browsers cannot cap how many files are picked, so the web app
  keeps the first 20 (100 in the quick add).
- **Cancelling:** the "+" opens the chooser during the tap, before the quick add screen
  opens, because browsers (Safari on iPhone above all) open a file chooser only right
  after a tap. A cancelled chooser picks nothing, so the member simply stays where they
  were; no `cancel` event or focus check is needed.

Alternative: a "gallery or camera" dialog with `capture`. It adds a step for no gain,
because the phone's chooser already offers the camera.

### 2. Preparing photos in the browser

`web/src/media/preparePhoto.ts`:

- **Read the metadata:** `exifr` reads only `DateTimeOriginal` (falling back to
  `CreateDate`) and the GPS position. The date goes to `takenAt` as an ISO timestamp in
  local time, with the same validity rules as `shared/exifTakenAt`. The position is kept
  only in memory, for `groupPhotos`.
- **Decode:** `createImageBitmap(file, { imageOrientation: 'from-image' })`, so photos
  come out upright. If it throws, the web app falls back to an `<img>` element.
- **Encode:**
  - draw the image on a canvas whose long side is at most 2048 px (never upscaled), then
    `canvas.toBlob('image/jpeg', 0.8)`;
  - draw the thumbnail from that result at 400 px, JPEG 0.7.

  Canvas output carries no EXIF, so the location is dropped.
- **Size check:** a file above `MAX_FILE_BYTES` fails as too large.
- **One photo at a time:** each bitmap is closed after use, to keep phone memory low.
- **Unreadable files** fail with `media.errors.generic`, for example HEIC on a desktop
  browser other than Safari.

The previews use object URLs of the thumbnails, revoked when the item leaves the list.

### 3. Upload client copied from the Expo app

- **`web/src/media/`:** `storage.ts` (types), `upload.ts` (XHR `PUT` with progress,
  `media-upload`, `media-complete`, `media-remove` through an `invoke` that maps
  `{ error: code }` with `mediaErrorKey`), and `usePhotoUploads.ts`.
- **`usePhotoUploads`:** the same state machine as the app, with batches of 20 through
  `chunks`. A failed transfer keeps its reserved slot for a retry, and a photo that
  `media-complete` rejects asks for a new slot.
- **Unit tests (vitest):** the batching and the retry logic run against a mocked
  provider.
- **`hasRoomFor`:** copied from the app, so the quick add and the split can refuse a full
  quota before creating anything. It reads `drive_connections` and the `media_usage` RPC.
  The server still enforces the quota on every reservation.
- **After a successful upload or delete:** `reload()` runs from the couple data store, so
  the Home, the Story and the Gallery show the change.

Alternative: share one upload module between the Expo app and the web app through
`packages/shared`. The Expo app is retired in change 6, so copying is simpler and leaves
the Expo app untouched.

### 4. Where photos are added

- **`PhotoUploadList`:** a grid of previews showing progress, a remove button before
  sending, an error and "Try again".
- **New moment form:**
  - a "Photos" section with "Add photo";
  - Save creates the moment, then uploads;
  - when every photo is stored, the moment screen opens;
  - otherwise the form stays with "Try again" and "Open moment", as in the app.
- **Moment and milestone screens:** "Add photo" next to the photos heading. Picking
  starts the upload at once, and the upload list shows under the thumbnails until every
  photo is done.

### 5. Quick add screen

- **Route:** `/add`, outside the tab layout, with Back. The "+" on the Home and the
  Gallery opens the file chooser, then hands the picked files to `/add` in memory. Opened
  directly, `/add` shows an "Add photos" button instead. That "+" is a single button: the Story keeps its Chapter/Milestone
  menu.
- **Steps, as in the app:** `picking → choose → other | newMoment | newMilestone | split →
  uploading`.
- **`choose`:** suggestions from `suggestDestinations`, then "New moment", "New
  milestone", "Other entry" and, when `groupPhotos` returns more than one group, "Split
  into N moments".
- **New entry forms:** they reuse the web form components and `createMoment` and
  `saveMilestone` from `data/write.ts`, dated by `earliestPhotoDay`.
- **Split step:** ported from `SuggestedMoments.tsx`, keeping its order:
  1. check room for all the photos;
  2. go group by group, oldest first: create the moment or use the matching entry;
  3. upload that group's photos.

  Moments already created stay if a later group fails. "Try again" resumes from the
  failed group.

### 6. Deleting a photo in the viewer

- **The button:** `usePhotoViewer` gets an optional `onDelete(photo)`. When it is given,
  the viewer shows a trash button.
- **Confirm and delete:** the button opens the existing `ConfirmDialog` (the app's
  `moments.detail.deletePhoto*` keys), then calls `media-remove` and `reload()`.
- **After the delete:** the viewer moves to the next photo (or the previous one, at the
  end), or closes when the list is empty.
- **Where it is turned on:** the entry screens and the Gallery. The Home's hero and
  recent photos do not delete.

### 7. Profile photo

`web/src/profile/photo.ts`, copied from the app:

- **Crop:** a dialog shows the photo in a square frame with a round guide (the avatar is
  round). Its state is a centre and a zoom in image pixels (`profile/crop.ts`, pure and
  unit-tested): zoom 1 is the largest square, up to 4×; the square is kept inside the
  image. Dragging moves the photo (one pointer), two pointers pinch, the wheel and a
  slider zoom, and the arrow keys move it. The result is a square as fractions of the
  image, so the displayed size and the decoded size need not match. No new dependency.
- **Prepare:** draw the chosen square (the centre square when none is given) at
  512 × 512 px on a canvas, and encode it as JPEG 0.85.
- **Upload:** `POST` to the avatar bucket at `avatarPath(userId, uuid)`.
- **Save:** update `profiles.avatar_path`, then delete the previous file. "Remove photo"
  clears `avatar_path` and `avatar_url`, then deletes the file.
- **Afterwards:** the auth profile reloads, so the Home updates.

### 8. Photo check removed

`PhotoCheck.tsx`, its Settings entry and the `web.photos.*` keys are deleted.
`exifr` stays, now used by `preparePhoto`.

## Data model

No change: no table, column, index, RLS policy or bucket policy changes. The web app
uses:

- the `media` rows (written only by the functions);
- `drive_connections` (read);
- the `media_usage` RPC;
- `profiles.avatar_path` and `avatar_url` (the member's own row);
- the `media` and avatar buckets, with their existing policies.

## Risks / Trade-offs

- **iPhone photos:**
  - iOS Safari turns HEIC into JPEG when picking, which keeps the date;
  - the location is kept only when the person allows it in the picker's options, so
    grouping by place may fall back to grouping by day.

  This is the same limit the photo check showed. The couple's phone test covers it.
- **Phone memory:** a 48 MP photo decoded into a canvas can exhaust memory. Mitigations:
  - process one photo at a time and close each bitmap;
  - use `createImageBitmap` with `resizeWidth`/`resizeHeight` where it is supported, so
    the full-size image is never drawn.
- **The tab is closed during an upload:** photos already completed stay. A reserved
  photo that was never completed stays pending, is not shown, and counts against the
  quota. The Expo app behaves the same way, and there is no cleanup job today. A
  server-side cleanup of old pending rows is noted as a follow-up.
- **Canvas colour:** canvas re-encoding may drop a wide-gamut colour profile, so colours
  can shift slightly. This is acceptable for 2048 px viewing copies.
- **No cancel event:** some browsers do not fire `cancel` on the file input. The focus
  fallback could close the quick add while the chooser is still slow to return files.
  It waits briefly before treating the pick as cancelled.

## Migration Plan

Web only:

- no migration and no function deploy;
- a push to `main` publishes the change on Cloudflare Pages;
- rollback: revert the commit.

## Open Questions

None. Storage settings and Drive connection are planned for change 4.
