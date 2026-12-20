# Proposal

## Why

The couple now adds and edits their story on the web (`web-story-editing`), but every
photo still has to be added in the Expo app. Photos are the heart of the app, so the web
app cannot replace the Expo app until it can add and remove them. This change brings the
app's photo features to the web, using the same server functions, storage rules and quota.

Roadmap phase: the second change of the web migration:

1. adding and editing the story (done);
2. photos (this change);
3. search and filters;
4. couple and account: first access, invites, couple settings, storage and Drive, and
   account deletion;
5. celebrations, with device reminders through web push;
6. retiring the Expo app.

The AI changes (8, 11, 13, 14) wait until the migration is done.

## What Changes

- **Add photos to a moment or a milestone:** on the new moment form, and with "Add photo"
  on the moment and milestone screens. The phone's own chooser offers the gallery, the
  camera and files. The same limits apply as in the app: up to 20 photos at a time per
  entry.
- **Prepared in the browser:** each photo is resized to 2048 px (JPEG 0.8) with a 400 px
  thumbnail (JPEG 0.7). Re-encoding drops all EXIF, so the location never leaves the
  device. Only the date the photo was taken is read and sent.
- **Upload with progress:** the same `media-upload` and `media-complete` functions as the
  app. Each photo goes to Supabase Storage or to the couple's connected Google Drive, as
  the server decides. Each photo shows its progress, a failed photo can be retried alone,
  and a full quota is reported before anything is sent.
- **Quick add:** a "+" on the Home and on the Gallery picks up to 100 photos first, then
  asks where they go:
  - an entry on the same day;
  - a new moment or milestone;
  - any other entry;
  - or "Split into N moments" when the photos form more than one group, as in the app
    (one group per day, split within a day when photos are more than 50 km apart).
- **Delete a photo:** "Delete photo" in the photo viewer, after confirming.
- **Profile photo:** add, change and remove your own photo in Settings. A crop step lets
  you frame the square (drag and zoom), as the phone's cropper did in the app; it is
  saved at 512 × 512 px.
- **Photo check removed:** the temporary "Photo check" section leaves Settings. Real
  uploads replace it.

Out of scope, for the next changes:

- the storage section in Settings (usage, connect or disconnect Google Drive) (change 4);
- search and filters (change 3);
- celebrations (change 5);
- videos (Drive only, later);
- AI analysis (after the migration).

The Expo app is not changed.

## Capabilities

### New Capabilities

- `web-photos`: adding photos to moments and milestones, the quick add with suggested
  moments, deleting a photo, and the profile photo in the web app. The rules themselves
  stay in `moment-photos`, `couple-storage`, `quick-add-photos`, `suggested-moments`,
  `photo-gallery` and `user-profile`.

### Modified Capabilities

- `web-preview`: "Photo check" is removed from Settings.

## Impact

- **Code:** `apps/web` only:
  - photo preparation in the browser (canvas re-encoding, the EXIF date with the existing
    `exifr`);
  - the upload client and its progress list;
  - "Add photo" on the moment form and on the entry screens;
  - the quick add screen with the split step;
  - "Delete photo" in the viewer;
  - the profile photo in Settings;
  - removing `PhotoCheck`.
- **Backend:** no change. It uses the existing `media-upload`, `media-complete`,
  `media-remove` and `media-view-links` functions, the `reserve_media` quota check, the
  `media` and avatar buckets and their policies. `media-upload` already passes the
  browser's `Origin` to Google, so Drive uploads work from the browser.
- **Translations:** mostly the app's existing keys (`media.*`, `quickAdd.*`, `moments.*`,
  `profile.*`). A few new web keys go into en, pt-BR and es. The `web.photos.*` keys of the
  photo check are removed.
- **Dependencies:** none new. `exifr` is already in `apps/web`. Resizing uses the
  browser's canvas.
- **RLS:** unchanged. Every write runs under the member's session. Uploads go through the
  existing functions, which check membership. Avatars use the bucket policies that allow
  only your own folder.
- **Cost:** storage and bandwidth as in the app. Photos are compressed before upload, and
  the 50 MB Supabase quota per couple still applies. A couple with Drive stores full
  photos in their own Drive. No AI calls.
- **Privacy:**
  - the location in a photo is read only in the browser, to group photos, and is never
    sent or stored;
  - uploaded files carry no EXIF;
  - upload and view links are never logged or shared.
- **Depends on:** `web-story-editing` (archived): the entry screens and the moment form.

## Follow-ups

- The `web-preview` spec still describes a read-only Story. A later change should update
  that requirement, now that `web-story-editing` covers editing.
- Pending `media` rows whose upload never finished (for example, the tab was closed) count
  against the quota forever, in the app and on the web. A scheduled cleanup of old
  pending rows needs its own change, with a migration.
- HEIC files picked on a desktop browser other than Safari cannot be decoded. They fail
  with the generic error; phones send JPEG.
