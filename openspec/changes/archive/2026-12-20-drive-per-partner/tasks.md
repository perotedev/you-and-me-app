# Tasks

## 0. Before starting

- [x] 0.1 `web-storage-and-drive` and `web-drive-free-space` are done and archived (this change modifies their requirements).

## 1. Database

- [x] 1.1 With the user's approval: migration `drive_per_partner` (idempotent): disconnect any connected row with a null `connected_by`, replace the `drive_connections_one_active` index with `drive_connections_one_active_per_member (couple_id, connected_by) where status = 'connected'`, and replace `reserve_media` to pick the sender's Drive, then the partner's, then Supabase. Apply locally.
- [x] 1.2 pgTAP `drive_per_partner.test.sql`: one connected Drive per member, two per couple; a second for the same member refused; destination per sender with two, one and no Drives; quota only for Supabase; `not_member`; members read both rows and a non-member none; after a disconnect the sender's photo goes to the partner's Drive. `pnpm supabase test db` passes.
- [x] 1.3 `pnpm db:types`; typecheck passes in web and the Expo app.

## 2. Server

- [x] 2.1 `memberDrive` and `coupleDrives` in `_shared/drive.ts`, replacing `connectedDrive`.
- [x] 2.2 `drive-connect`: `start` and `disconnect` per member; `quota` returns every connected Drive (`drives`, `failed` for unreadable ones, revoked ones disconnected and left out). Update the answer schema in `packages/shared/src/drive/schemas.ts` with tests; `pnpm functions:shared`.
- [x] 2.3 `drive-oauth-callback`: refuse only when the caller has a Drive; refuse a Google account connected by the partner with the new `drive.callback.accountInUse` text (en, pt-BR, es), dropping the new token unstored (revoking it would end the partner's grant, see design).
- [x] 2.4 Verify locally with `functions serve` and test rows: Bia's `start` works while Ana has a Drive; Bia's `disconnect` never touches Ana's row; `quota` lists both rows for both members and nothing for Cid; an upload by Ana with two rows reserves on Ana's connection, by Bia on Bia's.

## 3. Web

- [x] 3.1 `fetchDrives`, `hasRoomFor` and `useStorage` with lists, with unit tests (none, one, two Drives; errors).
- [x] 3.2 Storage section with "Your Google Drive" and the partner's Drive, the destination text for none, one and two Drives, per-Drive space bars, and new keys in en, pt-BR and es. Verify in the browser as Ana and Bia with test rows: none, Ana only (Bia can connect hers), both (each disconnects only their own), and the partner's account refusal text.
- [x] 3.3 Verify a moment with photos from Ana's Drive, Bia's Drive and the app's storage shows all of them in the moment, the Gallery and the viewer (test rows for the Drive photos' thumbnails).

## 4. Checks and release

- [x] 4.1 Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check`, `pnpm --filter web build`, `pnpm supabase test db` and `node scripts/check-secrets.mjs --all`, and confirm they pass.
- [x] 4.2 With the user's approval: push the migration to the cloud, deploy `drive-connect`, `drive-oauth-callback` and every function whose `_shared` copy changed, then commit and push the web and verify the Cloudflare Pages deploy. The couple connects both real Drives and checks that each one's photos land in their own "You & Me" folder and that both see all photos.
