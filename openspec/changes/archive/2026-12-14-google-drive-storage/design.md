# Design

## Context

- **Storage today:**
  - `StorageProvider` (`apps/app/src/media/storage.ts`) is couple-level and session based:
    `createUploadSessions`, `upload`, `complete`, `viewUrls`, `remove`;
  - `supabaseStorage` implements it with the `media-upload` and `media-complete` functions,
    signed upload URLs and signed view URLs;
  - deletion runs from the client with RLS.
- **`media` rows:**
  - columns: `storage_provider ('supabase' | 'gdrive')`, `storage_key`, `thumb_key`,
    `byte_size`, `thumb_byte_size`, `status ('pending' | 'ready')`, `uploaded_by`;
  - `reserve_media` takes a per-couple advisory lock, checks `media_usage` against the
    quota and creates pending rows;
  - `media-complete` checks the stored bytes start as JPEG.
- **Sign-in** uses Supabase's Google provider with no extra scopes. Its tokens are not
  stored and cannot serve Drive. The Google Cloud project has one Web OAuth client, and its
  consent screen is in "Testing".
- **Edge Functions on the default Supabase domain** serve `text/html` as `text/plain`, so a
  function cannot render a web page. Plain-text replies display fine.
- **Purge and account deletion** remove `media/{couple_id}/` files, then rows
  (`_shared/storage.ts`).

## Goals / Non-Goals

**Goals:**
- One partner's Drive stores the couple's full-size photos.
- Both partners upload and view; Google tokens stay on the server.
- Thumbnails stay in Supabase, and nothing breaks when the Drive goes away.

**Non-Goals:**
- videos;
- migrating existing photos;
- the Google Picker;
- choosing a folder;
- several Drives at once;
- native Google sign-in.

## Decisions

### 1. Data model

```
drive_connections
  id              uuid pk default gen_random_uuid()
  couple_id       uuid not null references couples(id) on delete cascade
  connected_by    uuid references auth.users(id) on delete set null
  google_account  text not null          -- Drive "about.user.permissionId", not the e-mail
  folder_id       text not null          -- the "You & Me" folder created by the app
  status          text not null check (status in ('connected','disconnected'))
  connected_at    timestamptz not null default now()
  disconnected_at timestamptz
  unique (couple_id, google_account)
  unique index drive_connections_one_active on (couple_id) where status = 'connected'

media
  + drive_connection_id uuid references drive_connections(id) on delete set null
  + check ((storage_provider = 'gdrive') = (drive_connection_id is not null))
      -- set null on cascade only happens when the couple goes, with the media
```

- **Storage keys:**
  - for `gdrive` rows, `storage_key` is the Drive file id and `thumb_key` stays a
    Supabase key, `{couple_id}/{id}_thumb.jpg`;
  - `byte_size` keeps the full size, which is shown to users but not counted.
- **RLS on `drive_connections`:**
  - `select` for members of the couple (`is_couple_member(couple_id)`);
  - no insert, update or delete for clients: only service-role functions write it.
- **Refresh tokens** live in Vault, one secret per connection, named
  `gdrive_refresh_<connection id>`. They are read and written only through
  `security definer` functions granted to `service_role`:
  - `drive_store_token(connection_id, token)` creates or updates the secret;
  - `drive_token(connection_id)` returns the token;
  - `drive_forget_token(connection_id)` deletes it.
- **`media_usage`** counts `thumb_byte_size` only for `gdrive` rows, and both sizes for
  `supabase` rows.
- **`reserve_media` gains the provider:**
  - when the couple has a connected Drive, it creates `gdrive` rows with
    `drive_connection_id` and a placeholder `storage_key` (`pending`), updated at
    completion;
  - the quota check uses only thumbnail sizes for them.

### 2. Connecting (browser OAuth with the server as the client)

1. Settings → "Connect Google Drive":
   - the app shows the notice: photos go to your Drive, which you can see and manage
     outside the app;
   - it then calls `drive-connect` `{ action: 'start' }`.
2. `drive-connect` (JWT verified, caller must be a member, no connected Drive) returns
   Google's authorization URL:
   - `scope=https://www.googleapis.com/auth/drive.file`, `access_type=offline`,
     `prompt=consent`, `include_granted_scopes=false`;
   - `redirect_uri=<SUPABASE_URL>/functions/v1/drive-oauth-callback`;
   - `state` = base64url `{couple, user, exp: now + 15 min, nonce}` plus an HMAC-SHA256
     signature with `MEDIA_LINK_SECRET`.
3. The app opens it with `WebBrowser.openBrowserAsync` on phones and a new tab on web. It
   refreshes the storage status when the app or tab regains focus. No deep link is needed,
   so it works in Expo Go.
4. `drive-oauth-callback` (`verify_jwt = false`) checks the state signature and expiry, and
   that the user is still a member with no connected Drive. Then it:
   - exchanges the code with `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`;
   - reads `about?fields=user(permissionId)`;
   - reuses that account's earlier connection for the couple if one exists (reconnect)
     and its folder if it still exists; otherwise it creates the "You & Me" folder;
   - stores the refresh token, sets the status to `connected`, and replies in plain text in
     the user's language: "Google Drive connected. You can close this page and go back to
     You & Me."

   On `error=access_denied` it replies "Nothing was changed." and stores nothing.
5. Status is read by the app straight from `drive_connections` (RLS) with the
   `connected_by` profile name, so no function call is needed.

### 3. Access tokens and losing access

- `_shared/drive.ts` exchanges the refresh token for an access token per request and caches
  it in memory for its lifetime within that function instance. Access tokens are never
  returned or logged.
- When Google answers `invalid_grant` (revoked or expired), `disconnect(connection)` runs:
  - it sets the status to `disconnected` and `disconnected_at`, and deletes the Vault
    secret;
  - the current request then falls back to Supabase (upload) or answers `drive_unavailable`
    (view or remove).
- **User disconnect:** `drive-connect` `{ action: 'disconnect' }`, allowed only for
  `connected_by`. It revokes the token at `https://oauth2.googleapis.com/revoke` (best
  effort) and then runs the same `disconnect`.
- **Account deletion:** `delete-account` disconnects every connected Drive the person
  connected before deleting the user.

### 4. Uploading to Drive

- **`media-upload`:** after `reserve_media` returns `gdrive` rows, for each photo the
  server opens a resumable session:
  `POST https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable` with
  - metadata `{ name: '<media id>.jpg', parents: [folder_id], mimeType: 'image/jpeg', appProperties: { mediaId } }`;
  - `X-Upload-Content-Length` set to the reserved size;
  - the caller's `Origin` header forwarded, so the browser may PUT to the session URL
    (Google applies CORS by the origin used to create the session).

  The response's upload session is `{ kind: 'gdrive', url }` for the photo, plus the usual
  signed Supabase upload for the thumbnail. A session URL is a one-use upload credential,
  not a Google token, and is never logged.
- **Device:** sends the photo with one `PUT` to the session URL, with progress through
  `XMLHttpRequest`, as today.
- **`media-complete`** for `gdrive` rows:
  - finds the file by `appProperties has { key='mediaId' and value='<id>' }` inside the
    folder;
  - checks the size equals the reserved `byte_size` and the first bytes are a JPEG (Range
    request);
  - checks the thumbnail as today;
  - then sets `storage_key` to the file id and marks the photo `ready`.

  When anything fails, it deletes the Drive file (if any), the thumbnail and the row, as
  for Supabase today. The device never sends the file id, so the server only trusts
  Google.
- **Disconnected while reserving:** when the Drive was disconnected between reservation and
  completion, the rows fail and the app says the photo failed. The next try goes to
  Supabase.

### 5. Viewing Drive photos

- `viewUrls(items, 'full')` sends `gdrive` items to `media-view-links` `{ mediaIds }`
  (JWT, membership through RLS). For each item with a connected connection, it returns
  `<SUPABASE_URL>/functions/v1/media-file?m=<id>&e=<exp>&s=<hmac>` with a 1-hour expiry,
  signed with `MEDIA_LINK_SECRET` over `m` and `e`. Items whose Drive is disconnected come
  back as `unavailable`.
- **`media-file`** (`verify_jwt = false`, `GET`):
  - checks the signature and expiry;
  - loads the row with the service role and checks its connection is connected;
  - streams `files/<id>?alt=media` from Google with `Content-Type: image/jpeg`,
    `Cache-Control: private, max-age=3600` and CORS headers, so `<img>`, `expo-image`
    and the share download all work;
  - answers 404 for anything wrong, without saying why.
- **Thumbnails** of `gdrive` photos are Supabase keys, so `viewUrls(items, 'thumb')` is
  unchanged.
- **App:**
  - `MediaItem` gains `provider` and `available`;
  - the gallery shows the thumbnail with the translated notice when `available` is false,
    and hides "Share".

### 6. Deleting

- **`media-remove`** `{ mediaIds }` (JWT, membership through RLS) replaces the client-side
  delete for every provider, so the rules live in one place:
  - Supabase: remove the files, then the rows;
  - `gdrive` and connected: delete the Drive file (a 404 counts as deleted) and the
    thumbnail, then the row;
  - `gdrive` and disconnected: remove the thumbnail and the row.
- **`purge-deleted-couples` and `delete-account`:** before purging a space, they delete its
  `gdrive` files through each connected connection, best effort, and remove the app folder
  when it is empty. A failure is counted and the rows are still purged, because the files
  then sit only in the owner's own Drive.

### 7. Secrets and setup

- **Function secrets:** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and
  `MEDIA_LINK_SECRET` (32 or more random characters, used for state and links). They go in
  `env.example` as placeholders. The README documents the setup.
- **Google Cloud (user):**
  - enable the Drive API;
  - add the redirect URIs to the Web client: the cloud URI
    `https://<ref>.supabase.co/functions/v1/drive-oauth-callback` and the local URI
    `http://127.0.0.1:54321/functions/v1/drive-oauth-callback`;
  - add the `drive.file` scope to the consent screen;
  - publish the app "In production". `drive.file` is non-sensitive, so no verification is
    needed. In "Testing", refresh tokens expire after 7 days.
- **`supabase/config.jsonc`:** `verify_jwt = false` for `drive-oauth-callback` and
  `media-file`.

### 8. Alternatives considered

- **Sending Drive access tokens to devices:** rejected by the architecture decision (no
  Google token on devices).
- **Making Drive files "anyone with the link":** rejected for privacy.
- **Asking for `drive.file` at sign-in through Supabase's provider:** every Google user
  would see the Drive request, and Supabase does not keep provider refresh tokens for us.
- **Thumbnails in Drive:** the user chose Supabase thumbnails, for speed and for
  resilience when the Drive is gone.

### 9. Notes from implementation

- **Public functions address:** locally `SUPABASE_URL` inside functions is the Docker-internal
  address, so the redirect URI and the `media-file` links use `FUNCTIONS_PUBLIC_URL` when it is
  set (local only); in the cloud they come from `SUPABASE_URL`.
- **Missing token:** a connection whose Vault token is gone is treated like `invalid_grant`:
  it is marked disconnected.
- **Upload fallback in the same request:** when `media-upload` finds the Drive unusable, it
  gives the reserved rows back and reserves once more, so that upload already goes to
  Supabase instead of failing.
- **Removing when access is lost:** `media-remove` treats a Drive that turns out to be
  unusable as disconnected (thumbnail and row removed, file left in that Drive) instead of
  answering `drive_unavailable`.
- **Purge counts:** `purge-deleted-couples` also answers `driveFailed`, the Drive files it
  could not delete. Purging a space and deleting an account also end the space's Drive
  connections, so no refresh token outlives them.

## Risks / Trade-offs

- **Bandwidth.** Full Drive photos stream through `media-file` and count toward the 5 GB
  per month. Thumbnails, which are most views, do not. A follow-up could cache in the
  client.
- **Folder moved or deleted by the owner in Drive.** Uploads fail on a missing parent. The
  server then recreates the folder and retries once. Moved files still open by id.
- **CORS for web uploads to Google.** It relies on forwarding `Origin` when creating the
  session. This is verified on web early (task 2.3). If it does not work, web uploads go
  through a function fallback (follow-up).
- **The consent screen still in "Testing".** Refresh tokens die after 7 days and the Drive
  shows as disconnected. The README makes publishing a required setup step.
- **The owner deletes photos directly in their Drive.** They show the disconnected notice
  (404 from Drive is treated as unavailable for that photo) until deleted in the app.

## Migration Plan

1. Migration (idempotent):
   - the `drive_connections` table with RLS and the new `media` column and check;
   - the Vault token functions;
   - the new `media_usage` and `reserve_media`;
   - grants.
2. Function secrets set by the user, then deploy the new and changed functions.
3. Google Cloud setup by the user.
4. Rollback:
   - stop offering "Connect";
   - Drive photos stay readable as long as the functions remain;
   - drop the table only after the media rows are gone.

## Open Questions / Follow-ups

- **Follow-up:** move existing Supabase photos into the Drive, to free quota.
- **Follow-up:** videos in Drive (its own change).
- **Follow-up:** publish the Google OAuth app to "In production". It needs a public home page
  and privacy policy on an authorized domain. Until then it stays in Testing: only listed
  test users (up to 100) can connect, and their Drive tokens expire after 7 days.
- **Follow-up:** a web upload fallback through a function if Google's CORS refuses
  browser uploads.
