# Tasks

## 1. Database

- [x] 1.1 Migration `20261214110000_profile_editing.sql` (design decisions 1 and 2): `avatar_path` with its own-folder check and update grant, bucket `avatars`, `avatar_path_owner` and the select, insert and delete Storage policies; verify it applies on a fresh `pnpm supabase db reset` and again without errors
- [x] 1.2 pgTAP `supabase/tests/profile_editing.test.sql`: the owner sets and clears `avatar_path`; a path outside their folder or not a `<uuid>.jpg` is refused; the partner cannot set it; the owner uploads to and deletes from their folder; the partner reads but cannot upload to or delete from it; an outsider, a former partner and a signed-out caller cannot read, upload or delete; verify `pnpm supabase test db` passes
- [x] 1.3 Regenerate types with `pnpm db:types`; verify `avatar_path` appears and typecheck passes

## 2. Shared and app

- [x] 2.1 `packages/shared/src/profile/` constants and `avatarPath` with unit tests (decision 8); translation keys `profile.*` in en, pt-BR and es (decision 9); verify `pnpm test` (including catalog parity) passes
- [x] 2.2 `pickProfilePhoto` (square, 512, JPEG) and the photo functions: upload and set, remove, with the order and clean-up of decision 3; export `readFileBlob`; verify typecheck and lint
- [x] 2.2b Camera (decision 10): `photoSource`, `PhotoSourceDialog`, `pickPhotos` and `usePhotoUploads.pick` with a source, "Add photos" on the new-moment form and the moment screen opens the dialog, `media.source.*` and `media.errors.cameraDenied` keys, `app.json` plugin; verify typecheck, lint, the parity test, and on web that "Add photos" still opens the file chooser directly
- [x] 2.3 `useAvatarUrl`, `Avatar` with skeleton and initial, `RemotePhoto` `onError` (decision 5); verify typecheck and lint
- [x] 2.4 Settings "Your profile" section with the name dialog, change and remove photo (decision 6), placed after the couple and invite sections; verify typecheck and lint
- [x] 2.5 Home shows both avatars with names when there is a partner (decision 7); verify typecheck and lint

## 3. Verification

- [x] 3.1 Verify on web against the local backend, in en, pt-BR and es: edit the name (valid, blank, cancel) and the partner sees it on home; choose a photo, it is square 512 × 512 JPEG without EXIF in `avatars/<uid>/`, replaces the previous file (deleted), and the partner sees it; remove it and the initial shows; skeleton while loading; a failed upload keeps the previous photo; an outsider gets no link to the photo
- [x] 3.2 With the user: `pnpm supabase db push --remote`, then read-only queries for the column, grant, bucket and policies
- [x] 3.3 With the user on the phone against the cloud: change name and photo from the gallery and from the camera (system square crop), add a moment photo with the camera (date kept, no location), refuse the camera once and see the message, see both photos on home on both devices, remove the photo
- [x] 3.4 Verify that `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check` and `pnpm supabase test db` pass
