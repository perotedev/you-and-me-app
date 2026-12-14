# Design

## Context

- `profiles` has `display_name` (≤ 80 characters) and `avatar_url` (the Google picture
  URL, set by `handle_new_user`). Clients may update `display_name`, `avatar_url` and
  `gender`; the partner reads the row through `profiles_select_partner`
  (`shares_couple_with(id)`).
- The display name is validated by `displayNameSchema` in `packages/shared/src/auth`,
  used by the first-access step (`complete-profile.tsx`).
- Moment photos live in the private bucket `media` under `<couple_id>/…`, uploaded through
  signed URLs that `media-upload` creates, checked by `media-complete`, and shown through
  one-hour signed links (`usePhotoUrls`, `RemotePhoto` with the skeleton).
- `preparePhoto.ts` picks images (`expo-image-picker`), re-encodes them with
  `expo-image-manipulator` (which drops EXIF) and reads files into Blobs with React
  Native's XHR on native (`readFileBlob`, since `expo/fetch` cannot read `file://`).
- `AuthProvider` exposes `profile`, `couple` (with `members`, the profiles of both) and
  `refreshProfile` / `refreshCouple`.
- Home shows the partner's `avatar_url` with React Native `Image`, or an initial.

## Goals / Non-Goals

**Goals:**
- One photo per person, private to the person and their current partner.
- Reuse the moment-photo pieces (re-encoding, signed links, skeleton) instead of a second
  pipeline.

**Non-Goals:**
- An Edge Function for avatars: no quota to reserve and nothing to sign on the server
  (see decision 2).
- Server-side image validation beyond the bucket's size and type limits.

## Decisions

1. **Data model.** Migration `20261214110000_profile_editing.sql`, idempotent:

   ```sql
   alter table public.profiles add column if not exists avatar_path text;
   -- Only a file in the owner's own folder: '<id>/<uuid>.jpg'.
   alter table public.profiles drop constraint if exists profiles_avatar_path_own;
   alter table public.profiles add constraint profiles_avatar_path_own check (
     avatar_path is null
     or avatar_path ~ ('^' || id::text || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$')
   );
   grant update (avatar_path) on public.profiles to authenticated;
   ```

   `profiles` RLS is unchanged: the owner updates, the partner reads. The photo shown is
   `avatar_path` when set, else `avatar_url` (Google), else the initial. "Remove photo"
   sets both to null.

2. **Bucket `avatars`, uploaded directly by the owner.**

   ```sql
   insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
   values ('avatars', 'avatars', false, 1048576, array['image/jpeg'])
   on conflict (id) do nothing;
   ```

   `public.avatar_path_owner(path)` returns the first folder as a uuid (like
   `media_path_couple`). Policies on `storage.objects` for `bucket_id = 'avatars'`:
   - select: `avatar_path_owner(name) = auth.uid() or shares_couple_with(avatar_path_owner(name))`;
   - insert: `avatar_path_owner(name) = auth.uid()`;
   - delete: `avatar_path_owner(name) = auth.uid()`;
   - no update: every upload gets a new name (`<uid>/<random uuid>.jpg`), so a cached link
     never shows an old photo.

   Alternative: an Edge Function like `media-upload`. It earns its keep for moments
   (quota, pending rows, JPEG check). A profile photo is one file of at most 1 MB per
   person with no quota, so a direct upload with Storage policies is enough.

3. **Order of a change of photo:** pick → square crop and resize on the device → upload to
   `avatars/<uid>/<uuid>.jpg` → update `profiles.avatar_path` → delete the previous file
   (best effort) → `refreshProfile()` and `refreshCouple()`. If the upload or the update
   fails, the new file is deleted when possible and the old photo stays. "Remove photo"
   updates the row first and then deletes the file. A failed delete leaves an orphan
   only the owner can reach. `account-deletion` removes the whole folder.

4. **Square photo on the device.** `pickProfilePhoto(source)` in `profile/`: one image
   from the gallery or the camera (decision 10), `allowsEditing: true, aspect: [1, 1]` (the system crop on Android and iOS; ignored on
   web). Then `ImageManipulator` crops the centre square (a no-op after the system crop),
   resizes to 512 × 512 and saves JPEG at quality 0.85, which drops EXIF.
   `readFileBlob` is exported from `media/preparePhoto.ts` and reused.

5. **`Avatar` component** (`profile/Avatar.tsx`): `{ profile, size }`, round. A stored photo
   uses `RemotePhoto` (skeleton, memory cache keyed by the path); a Google picture uses
   `RemotePhoto` with its URL. With no photo, or after a load error (`RemotePhoto` gets
   an optional `onError`), it shows the initial on the `tint` background. Links come from
   `useAvatarUrl(path)`, one signed URL per path for one hour, fetched again when the
   path changes.

6. **Settings › "Your profile"** (`profile/ProfileSettings.tsx`), placed after the couple
   and invite sections: the `Avatar` (96 px), the name, "Edit name" (a `Dialog` with a
   `Field`, `displayNameSchema` and the existing `auth.completeProfile` error keys),
   "Change photo" (busy while it works, error text under it) and "Remove photo" (a
   `ConfirmDialog`, only when there is a photo).

7. **Home.** When there is a partner: both `Avatar`s (72 px) side by side with each
   name under it, replacing "With Ana". Without a partner, home is unchanged.

8. **Shared rules** in `packages/shared/src/profile/`: `AVATAR_SIZE = 512`,
   `AVATAR_MAX_BYTES = 1048576`, `AVATAR_BUCKET = 'avatars'` and `avatarPath(userId, id)`,
   with unit tests. The bucket limit in the migration uses the same number.

9. **Translations** (en, pt-BR, es) under `profile.*`: `title`, `editName`,
   `editNameTitle`, `save`, `cancel`, `changePhoto`, `removePhoto`, `removePhotoTitle`,
   `removePhotoBody`, `confirmRemove`, `nameLabel`, `addPhoto` (shown instead of "Change photo" when there is none) and `photoOf` (the avatar's label); `home.withPartner` is removed; errors `profile.errors.photoFailed` and
   `profile.errors.nameFailed`.

10. **Camera.** `media/photoSource.ts`: `PhotoSource = 'library' | 'camera'` and
    `launchPicker(source, options)` over `launchImageLibraryAsync` /
    `launchCameraAsync`; `ensureCameraPermission()` calls
    `requestCameraPermissionsAsync`. A shared `PhotoSourceDialog` (`components/`, on the
    existing `Dialog`) offers "Take photo", "Choose from gallery" and "Cancel"; a refused
    permission shows `media.errors.cameraDenied` in the dialog, which stays open. On web
    the dialog is skipped and the file chooser opens directly. `pickPhotos(limit, source)`
    and `usePhotoUploads.pick(limit, source)` take the source; the camera returns one
    photo with EXIF, read only for the date as today. The new-moment form and the moment
    screen open the dialog from "Add photos". Keys `media.source.*` (`title`, `camera`,
    `library`, `cancel`) and `media.errors.cameraDenied` in en, pt-BR and es. `app.json`
    adds `["expo-image-picker", { "photosPermission": "...", "cameraPermission": "...", "microphonePermission": false }]`.

## Risks / Trade-offs

- [Camera behaviour differs between Expo Go and a store build] → permission texts come
  from `app.json` only in builds; Expo Go shows its own. Tested in Expo Go now.

- [The bucket checks the declared type, not the bytes] → only the owner can upload and
  only the owner and partner can see the file; the app always sends a re-encoded JPEG.
  An Edge Function check can be added if photos are ever shown more widely.
- [The Google picture is loaded from Google] → as today; it disappears once a photo is
  chosen or removed.
- [Orphaned files after a failed delete] → owner-only, small, and removed with the
  account; noted for `account-deletion`.
- [A former partner keeps an old signed link for up to an hour] → same as moment photos;
  links are short-lived and never stored.

## Migration Plan

1. Apply the migration locally, run pgTAP, regenerate types.
2. With the user's approval, `pnpm supabase db push --remote`; verify the column, the
   grant, the bucket and the policies with read-only queries.
3. Ship the app. Rollback: revert the app; the column and the bucket can stay (unused).
