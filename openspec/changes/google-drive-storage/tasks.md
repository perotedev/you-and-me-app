# Tasks

## 1. Database

- [x] 1.1 Migration: `drive_connections` with RLS (members select, no client writes), `media.drive_connection_id` with its check, Vault token functions for `service_role` only (design decision 1); verify it applies twice
- [x] 1.2 Migration part: `media_usage` counting only thumbnails of `gdrive` rows and `reserve_media` creating `gdrive` rows when a Drive is connected (decision 1); verify it applies twice and existing pgTAP tests pass
- [x] 1.3 pgTAP `drive_storage.test.sql`: members read their couple's connection and outsiders and former partners do not, clients cannot write it or call the token functions, one connected Drive per couple, `reserve_media` provider choice and thumbnail-only quota, the media check; verify `pnpm supabase test db` passes
- [x] 1.4 Regenerate database types with `pnpm db:types`; verify `pnpm typecheck` passes

## 2. Edge Functions

- [x] 2.1 `_shared/drive.ts` (token refresh, `invalid_grant` → disconnect, Drive calls) and signed state and link helpers with unit-testable pure parts in `packages/shared`, with tests (signature, expiry, tampering)
- [x] 2.2 `drive-connect` (start, disconnect) and `drive-oauth-callback` (decision 2), config `verify_jwt = false` for the callback; verify locally with a real Google test account: connect creates the folder and a connected row, denial changes nothing, forged or expired state is refused, a non-member is refused, the partner cannot disconnect, reconnecting the same account reuses the connection
- [ ] 2.3 `media-upload` and `media-complete` for `gdrive` (decision 4); verify locally on web and on a phone that a photo lands in the Drive folder and its thumbnail in Supabase, a wrong size or non-JPEG is rejected and cleaned up, and a revoked token falls back to Supabase on the next upload
- [x] 2.4 `media-view-links` and `media-file` (decision 5), config `verify_jwt = false` for `media-file`; verify that a member gets a working link, an outsider gets nothing, an altered or expired link is refused, and a disconnected Drive returns `unavailable`
- [ ] 2.5 `media-remove` for both providers (decision 6) and the purge and account-deletion updates; verify Drive files are deleted when connected and left when disconnected, and the existing purge and delete-account checks still pass
- [x] 2.6 README and `env.example`: Google Cloud steps (Drive API, redirect URIs, scope, publishing), the three secrets; verify the secret scan passes

## 3. App

- [x] 3.1 Translation keys (storage section, connect notice, disconnect confirmation, disconnected photo notice, errors, callback replies) in en, pt-BR and es; verify the parity test passes
- [x] 3.2 Settings "Storage" section: status, connect with the notice and focus refresh, disconnect for the connector only (decision 2); verify on web
- [x] 3.3 Drive support behind `StorageProvider` (session kinds, view links, `media-remove`), the moments-screen storage line and the disconnected-photo notice in the gallery without "Share" (decisions 4–6); verify on web: upload, open, share and delete a Drive photo, then disconnect and see the notice, reconnect and see it again

## 4. Cloud and devices

- [x] 4.1 With the user: Google Cloud setup, function secrets, `pnpm supabase db push --remote`, deploy the functions; verify with read-only queries the table, RLS and grants
- [x] 4.2 Walk through on two phones against the cloud: Ana connects, Bia (e-mail only) uploads and views, Ana disconnects and both see the notice, Ana reconnects; verify that `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check` and `pnpm supabase test db` pass
