# Proposal

## Why

Chapters and milestones give the couple's story a shape, but there is still nowhere to keep
what actually happened: a trip, a dinner, the photos from that day. Moments with photos are
the core of the product ("a smart drive for the couple"), and everything after this change
(Google Drive storage, timeline, AI analysis, search, celebrations) builds on moments and
their media.

This is roadmap change 5. It also lays down two architecture decisions for later changes:
the couple-level, upload-session based `StorageProvider`, and the moment's `language`
column used by full-text search in change 10.

## What Changes

- A couple can create a moment: a title, the date it happened or a period (start and end),
  an optional place and description, and its language (defaults to the author's app
  language). Either member can view and delete the couple's moments.
- A member can add photos to a moment, from the phone's gallery or the computer, several
  at once. Each photo is compressed on the device (long side up to 2048 px, JPEG) and gets
  a small thumbnail made on the device; the date it was taken is read from the photo's
  EXIF when available. Location and other EXIF data are not kept and are stripped from the
  stored image.
- Photos are stored in Supabase Storage in a private bucket, one folder per couple. Bytes go
  straight from the device to Storage through signed upload URLs created by an Edge
  Function; nothing private is publicly reachable, and photos are shown through short-lived
  signed URLs.
- Each couple has a storage quota in Supabase Storage of **50 MB**, defined once as a
  constant in `packages/shared` (`SUPABASE_STORAGE_QUOTA_BYTES`) so it can be changed
  later. With the compression above this is roughly 100 photos. The quota is enforced on
  the server; the moments screen shows how much is used.
- Members can see a moment's photos in a grid and open one full size, and delete a photo
  (frees its space).
- Screens: a moments list (newest first) reachable from home, a new-moment form with
  photos, and a moment screen with its photos.
- New app dependencies (Expo SDK packages, approval needed before installing):
  `expo-image-picker` (choose photos, read EXIF) and `expo-image-manipulator`
  (compress, thumbnail, strip metadata).

Out of scope (later changes): videos (wait for Google Drive, change 6); Google Drive
storage (change 6); editing a moment's fields, tags, people, mood and showing moments in
the story timeline (change 7); AI analysis (change 8); photos not attached to a moment and
suggested moments (change 9); search (changes 10–11). Deleting a deleted couple's files
(and the 24-hour restore window) is the next change, `couple-space-deletion-grace`.

## Capabilities

### New Capabilities
- `couple-moments`: creating, listing, viewing and deleting a couple's moments, their date
  or period, place, description and language, and who can do it.
- `moment-photos`: adding photos to a moment (device compression, thumbnails, EXIF date,
  stripped metadata), viewing and deleting them, private storage and the per-couple quota.

### Modified Capabilities
(none)

## Impact

- **Database:** new tables `moments` and `media`, a private Storage bucket `media` with
  per-couple path policies, helper functions for quota usage; pgTAP tests for all of it;
  regenerated types.
- **Edge Functions:** `media-upload` (checks membership and quota, creates pending media
  rows and signed upload URLs) and `media-complete` (checks the uploaded files and marks
  them ready). Both validate input with Zod and verify the user's JWT.
- **App:** moments list, new-moment form, moment screen, photo picker and upload with
  progress, a `StorageProvider` interface with a Supabase implementation, translations in
  en, pt-BR and es. Two new dependencies (above).
- **RLS:** every new table and the bucket are restricted to members of the couple; clients
  cannot write media rows or upload outside a signed URL.
- **Cost:** Supabase Storage grows by at most 50 MB per couple (free tier: 1 GB); bandwidth
  is kept low by showing thumbnails in lists and loading full photos only when opened.
  No AI calls.
- **Privacy:** photos are private to the couple; GPS and other EXIF are removed before
  upload; signed URLs are never logged and expire within an hour.

## Follow-up

- Asked by the user on 2026-12-13, planned as separate changes:
  - `profile-editing` (right after this change): each person edits their own name and photo
    in Settings (the e-mail or Google values are not always what they want), and home shows
    both members' photos once the partner has joined. Reuses this change's photo picker.
  - `account-deletion` (after `couple-space-deletion-grace`): a person can delete their own
    account; reuses the space purge of that change.
