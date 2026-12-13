# Design

## Context

- Couples, members and `public.is_couple_member(uuid)` exist (change 3); chapters and
  milestones (change 4) set the pattern this change follows: direct writes under RLS with
  column grants and a before-write trigger that trims text, sets `created_by = auth.uid()`
  and raises fixed P0001 codes; dates allow UTC today + 1 for time zones; pgTAP tests per
  table; generated types; Zod schemas in `packages/shared` with error keys mapped by code.
- Edge Functions follow `send-invite`: CORS, Zod input from `supabase/functions/_shared`
  (copied by `pnpm functions:shared`), the caller's JWT checked with a client built from the
  `Authorization` header, service role only where needed, nothing private logged.
- `openspec/config.yaml` fixes: a couple-level, upload-session based `StorageProvider`
  (Supabase: signed upload URL; Drive later: resumable session), bytes never through Edge
  Functions, `media.uploaded_by` separate from where it is stored, `storage_provider =
  supabase | gdrive`, thumbnails and EXIF made on the device, `moments.language`.
- Profiles store the app language (`profiles.locale`, change 2).
- The project is on the Supabase free tier: 1 GB Storage, 5 GB bandwidth per month.
- `sign-out-anywhere` is planned to land before this change; new screens need nothing for it.

## Goals / Non-Goals

**Goals:**
- Moments with date or period, place, description and language, under RLS.
- Photo upload with on-device compression, thumbnails and EXIF date, straight to a private
  bucket, with a server-enforced per-couple quota.
- A `StorageProvider` shape that Google Drive (change 6) can implement without changing
  screens or tables.

**Non-Goals:**
- Videos, Drive, editing moments, tags/people/mood, timeline placement, AI, loose photos,
  search (later changes, see proposal).
- Deleting Storage files when a couple's space is deleted (change `couple-space-deletion-grace`).
- Offline queueing or background upload after the app is closed.

## Decisions

### 1. Data model

```
moments
  id            uuid pk default gen_random_uuid()
  couple_id     uuid not null references couples(id) on delete cascade
  title         text not null check (char_length(title) between 1 and 120)
  happened_on   date not null
  ended_on      date null check (ended_on is null or ended_on >= happened_on)
  place         text null check (char_length(place) between 1 and 120)
  description   text null check (char_length(description) between 1 and 2000)
  language      text not null check (language in ('en','pt-BR','es'))
  created_by    uuid null references auth.users(id) on delete set null
  created_at, updated_at timestamptz not null default now()
  index moments_couple_date (couple_id, happened_on desc, created_at desc)

media
  id                uuid pk default gen_random_uuid()
  couple_id         uuid not null references couples(id) on delete cascade
  moment_id         uuid not null references moments(id) on delete cascade
  kind              text not null default 'photo' check (kind in ('photo'))
  storage_provider  text not null check (storage_provider in ('supabase','gdrive'))
  storage_key       text not null        -- '{couple_id}/{id}.jpg' in Supabase
  thumb_key         text not null        -- '{couple_id}/{id}_thumb.jpg'
  mime_type         text not null check (mime_type = 'image/jpeg')
  width, height     int not null check (> 0 and <= 2048)
  byte_size         int not null check (> 0)
  thumb_byte_size   int not null check (> 0)
  taken_at          timestamptz null     -- EXIF DateTimeOriginal, nothing else from EXIF
  status            text not null default 'pending' check (status in ('pending','ready'))
  uploaded_by       uuid null references auth.users(id) on delete set null
  created_at        timestamptz not null default now()
  index media_moment (moment_id, created_at)
  index media_couple_status (couple_id, status)
```

`kind` and `storage_provider` keep their future values open (`video`, `gdrive`) without a
type change. `moment_id` is required now; change 9 (loose photos) may relax it.

### 2. RLS and grants

- `moments`: RLS on; select / insert / delete policies with `is_couple_member(couple_id)`;
  grants: select, delete, and insert on (`couple_id`, `title`, `happened_on`, `ended_on`,
  `place`, `description`, `language`). No update grant yet (editing is change 7).
  `moments_before_write` trims text, turns blank optional text into null, sets
  `created_by`, raises `invalid_title`, `invalid_place`, `invalid_description`,
  `future_date`, `invalid_period`.
- `media`: RLS on; select policy for members of the couple and `status = 'ready'`
  (pending rows are private to the functions); delete policy for members. Grants:
  select, delete only. Inserts and the `pending → ready` update come only from the
  functions (service role). A `media_before_delete` trigger is not needed: the app
  deletes the files first (decision 5).
- Storage bucket `media`: private, `file_size_limit` 5 MB, `allowed_mime_types`
  `image/jpeg`, created by the migration with `on conflict do nothing`. Policies on
  `storage.objects` for `bucket_id = 'media'`: select and delete when
  `is_couple_member(((storage.foldername(name))[1])::uuid)`; no insert or update policy,
  so the only way in is a signed upload URL made by `media-upload`.

### 3. Quota

- `SUPABASE_STORAGE_QUOTA_BYTES = 50 * 1024 * 1024` in `packages/shared/src/media`
  (copied into `_shared` for the functions). Changing the number is the only edit needed
  to change the quota.
- Usage = `sum(byte_size + thumb_byte_size)` of the couple's media with
  `storage_provider = 'supabase'`, pending and ready, read by a security-definer function
  `media_usage(couple_id)` callable by members (shown on the moments screen) and by the
  functions. Pending rows count so two uploads at once cannot both pass.
- `media-upload` first removes the couple's pending rows (and any files) older than one
  hour, then refuses with `quota_exceeded` when usage + the request would pass the quota.

### 4. Upload flow and `StorageProvider`

```
device: pick → compress (2048 px, JPEG 0.8) + thumbnail (400 px, JPEG 0.7) + EXIF date
   │ POST media-upload { momentId, files: [{ byteSize, thumbByteSize, width, height, takenAt }] }
   ▼
media-upload (JWT; member of the moment's couple; ≤ 20 files; quota)
   inserts pending media rows (uploaded_by = caller)
   returns per file { mediaId, uploadUrl, thumbUploadUrl }   (createSignedUploadUrl, 2 h)
   │
device: PUT bytes to each signed URL (progress per photo, retry per photo)
   │ POST media-complete { mediaIds }
   ▼
media-complete (JWT; member): for each id, reads both objects' metadata with the service
   role; size and type must match the row and each file must start with the JPEG
   signature `FF D8 FF` (first 3 bytes read with an HTTP Range request), else the row and
   files are removed and the id is reported failed; otherwise status = 'ready'.
```

App interface (`apps/app/src/media/storage.ts`), couple-level and session based:

```ts
interface StorageProvider {
  createUploadSessions(momentId: string, files: UploadFileInfo[]): Promise<UploadSession[]>;
  upload(session: UploadSession, file: PreparedPhoto, onProgress: (ratio: number) => void): Promise<void>;
  complete(mediaIds: string[]): Promise<CompleteResult>;
  viewUrls(media: MediaRow[], variant: 'thumb' | 'full'): Promise<Map<string, string>>;
  remove(media: MediaRow[]): Promise<void>;
}
```

`supabaseStorage` implements it with the two functions, `uploadToSignedUrl`,
`createSignedUrls` (1 h) and `remove`. Change 6 adds a Drive implementation chosen by the
couple's storage destination.

### 5. Deleting

The app deletes files before rows: for a photo, `storage.remove([key, thumb_key])` then
`delete from media`; for a moment, remove all its files, then `delete from moments`
(rows cascade). Both go through Storage and table policies for members. If file removal
fails, the row is kept and the error shown, so nothing is left unreachable but counted.

### 6. Device processing

- `expo-image-picker` (`allowsMultipleSelection`, `selectionLimit: 20`, `exif: true`,
  images only). On web, EXIF is usually absent: `taken_at` stays null.
- `expo-image-manipulator`: resize so the long side is at most 2048 px (never upscale),
  save as JPEG 0.8; thumbnail 400 px JPEG 0.7. Re-encoding drops all EXIF, including GPS,
  from both files.
- `taken_at` from `DateTimeOriginal` (fallback `DateTime`), parsed as local time; nothing
  else from EXIF is kept or sent.

### 7. Screens and translations

- `(app)/moments/index`: usage line (`12 MB of 50 MB`), list newest first with the first
  photo's thumbnail, empty state, "New moment". Home gets a "Moments" link next to
  "Our story".
- `(app)/moments/new`: title, date, "it lasted several days" toggle with end date, place,
  description, language (three chips, default the app language), photos with "Add
  photos". Saving creates the moment, then uploads; per-photo progress and retry; on full
  quota the moment is kept and the photos not stored are listed.
- `(app)/moments/[id]`: details, photo grid (thumbnails), add photos, open full size, delete
  a photo, delete the moment (inline confirmations, as in change 4).
- Shared: `momentSchema` (Zod) and `momentErrorKey` / `mediaErrorKey` in
  `packages/shared/src/moments` and `src/media`; a `formatBytes` helper with the app's
  number formatting; new keys in en, pt-BR and es.

### 8. Errors

Function errors are `{ error: code }` with codes `not_authenticated` (401), `not_member`
(403), `invalid_input` (400), `too_many_files` (400), `quota_exceeded` (409),
`upload_mismatch` (per id in `media-complete`). The app maps them to translation keys;
server messages are never shown.

## Risks / Trade-offs

- [Files of a deleted couple stay in the bucket] → not counted in anyone's quota but use
  the project's 1 GB until the next change, `couple-space-deletion-grace`, which purges a
  deleted space's rows and `media/{couple_id}/` files after a 24-hour restore window.
- [A client could upload different bytes than declared] → `media-complete` checks size,
  type and the JPEG signature of each file, and the bucket caps each file at 5 MB and JPEG
  only. (Found on Android: `expo/fetch` read a `file://` image as a 14-byte Blob whose size
  matched its declaration; the app now reads local files with React Native's XHR.)
- [Abandoned uploads hold quota] → pending rows expire after one hour and are cleaned on the
  couple's next upload.
- [50 MB is about 100 photos] → by choice, until Drive (change 6); the constant makes
  raising it a one-line change.
- [Signed URLs in memory] → 1 h expiry, never logged or stored.

## Migration Plan

1. Migration (idempotent): tables, indexes, triggers, grants, policies, bucket, Storage
   policies, `media_usage`. 2. `pnpm db:types`. 3. Deploy `media-upload` and
   `media-complete`. Rollback: drop the functions and tables; the bucket can stay empty.
