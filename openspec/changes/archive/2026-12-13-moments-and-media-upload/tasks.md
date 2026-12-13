# Tasks

## 1. Database

- [x] 1.1 Migration for `moments` (table, index, `moments_before_write`, `set_updated_at`, grants, policies) as in design decisions 1–2; verify it applies twice with `pnpm supabase db reset` and a rerun
- [x] 1.2 Migration part for `media`, `media_usage(couple_id)`, the private `media` bucket and its Storage policies (decisions 1–3); verify it applies twice
- [x] 1.3 pgTAP `moments.test.sql`: rules and codes, member and partner can create, read and delete, outsider, former partner and anon cannot, no update, cascade with the couple; verify `pnpm supabase test db` passes
- [x] 1.4 pgTAP `media.test.sql`: clients cannot insert or update media, pending rows are hidden, members read and delete ready rows, Storage select and delete by couple folder only, no client upload outside a signed URL, `media_usage` for members only; verify `pnpm supabase test db` passes
- [x] 1.5 Regenerate database types with `pnpm db:types`; verify `pnpm typecheck` passes

## 2. Shared

- [x] 2.1 `packages/shared/src/moments`: `momentSchema`, limits, `momentErrorKey` with tests; verify `pnpm --filter shared test` passes
- [x] 2.2 `packages/shared/src/media`: `SUPABASE_STORAGE_QUOTA_BYTES` (50 MB), upload request schemas, `mediaErrorKey`, `formatBytes`, EXIF date parsing, with tests; copy to `_shared` with `pnpm functions:shared`; verify tests and the `_shared` check pass
- [x] 2.3 Translation keys for moments, photos, quota and errors in en, pt-BR and es; verify the catalog parity test passes

## 3. Edge Functions

- [x] 3.1 `media-upload` (decisions 3, 4, 8): JWT, membership of the moment's couple, at most 20 files, pending cleanup, quota, pending rows and signed upload URLs; verify locally with `functions serve`: 401 without a token, 403 for an outsider, 409 over the quota, URLs for a member
- [x] 3.2 `media-complete`: checks size, type and JPEG signature of both objects, marks ready, removes mismatches; verify locally: a correct upload becomes ready, a wrong size or non-JPEG content is removed and reported

## 4. App

- [x] 4.1 Ask the user to approve `expo-image-picker` and `expo-image-manipulator`, then install them with `npx expo install`; verify typecheck passes
- [x] 4.2 Photo preparation (decision 6): pick, compress, thumbnail, EXIF date only; verify on web that output is JPEG ≤ 2048 px and has no EXIF
- [x] 4.3 `StorageProvider` and `supabaseStorage` (decision 4), with per-photo progress, retry and completion; verify typecheck
- [x] 4.4 Moments list with usage line and empty state, and the "Moments" link on home; verify on web in en, pt-BR and es
- [x] 4.5 New-moment form with date or period, place, description, language and photos, per-photo progress, retry and full-quota message; verify on web the spec's moment and upload scenarios
- [x] 4.6 Moment screen: details, photo grid, full-size view, add photos, delete a photo and delete the moment with confirmation; verify on web that space is freed and files are gone from the bucket

## 5. Cloud and devices

- [x] 5.1 With the user: `pnpm supabase db push --remote`, deploy `media-upload` and `media-complete`; verify with read-only queries the tables, policies, bucket and Storage policies
- [x] 5.2 Walk through on two devices against the cloud (phone and web): create moments with photos from the phone gallery, see them on the other device, EXIF date kept, location gone, quota line, delete photo and moment; verify that `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check` and `pnpm supabase test db` pass
