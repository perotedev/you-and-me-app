# Design

## Context

- **Data model today** (`20261214140000_google_drive_storage.sql`): `drive_connections`
  (`couple_id`, `connected_by`, `google_account`, `folder_id`, `status`, …), unique
  `(couple_id, google_account)`, and the partial unique index
  `drive_connections_one_active (couple_id) where status = 'connected'`. Tokens live in
  Vault (`drive_token`, `drive_forget_token`, `drive_disconnect`). RLS: members may select;
  writes only through the service role.
- **Destination today:** `reserve_media` (latest in
  `20261214160000_gallery_and_milestone_photos.sql`) locks the couple, picks *the*
  connected row of the couple, counts only the bytes Supabase will hold against the quota,
  and inserts `media` rows with `storage_provider`, `drive_connection_id` and
  `storage_key` (`pending` for Drive).
- **Per-photo reads already work:** `media-view-links`, `media-file`, `media-remove`,
  `gallery_page` join each photo's own `drive_connection_id`.
- **Single-Drive assumptions to change:** `connectedDrive(admin, coupleId)` with
  `maybeSingle()` in `drive-connect` and `drive-oauth-callback`; `fetchDrive` in the web
  (`maybeSingle()`), used by `hasRoomFor` and `useStorage`; the `quota` action of
  `web-drive-free-space` (one Drive).
- **Already per person:** `disconnectPersonDrives` (account deletion), `clearCoupleDrives`
  (space purge), `media-upload`'s second attempt after `DriveUnavailable`.
- **Order:** this change builds on `web-storage-and-drive` and `web-drive-free-space`;
  both are archived first, because this change's deltas modify their requirements.

## Goals / Non-Goals

**Goals:** at most one connected Drive per member; destination per sender (own, partner's,
app); everything else keeps working per photo.

**Non-Goals:** moving photos, choosing the destination per upload, more than two Drives,
updating the retired Expo app's screens (it must still compile).

## Decisions

### 1. Migration `2026122xxxxxxx_drive_per_partner.sql` (idempotent)

```sql
drop index if exists public.drive_connections_one_active;
create unique index if not exists drive_connections_one_active_per_member
  on public.drive_connections (couple_id, connected_by) where status = 'connected';
```

`connected_by` is set for every connected row today (the callback sets it, and account
deletion disconnects before the user row goes, which sets it null). A connected row with a
null `connected_by` could repeat under this index, so the migration first disconnects any
such row (none expected; logged count only).

`reserve_media` is replaced (`create or replace`, same signature and grants) so the
destination is picked per sender, under the same advisory lock:

```sql
select * into drive from public.drive_connections c
  where c.couple_id = target_couple and c.status = 'connected'
  order by (c.connected_by = uploader) desc, c.connected_at
  limit 1;
```

The sender's own Drive first, else the partner's; nothing else changes (quota counting,
keys, returned columns). RLS policies and grants are unchanged.

pgTAP (`supabase/tests/drive_per_partner.test.sql`):
- two connected rows for one couple (one per member) are accepted; a second connected row
  for the same member is refused by the index;
- `reserve_media` sends Ana's file to Ana's connection and Bia's to Bia's; with only Ana's,
  Bia's file goes to Ana's; with none, to Supabase and the quota applies;
- a non-member uploader gets `not_member`; members still read both rows, a non-member
  reads none;
- after Ana's row is disconnected, Ana's file goes to Bia's connection.

Then `pnpm db:types`.

### 2. Edge Functions

- `_shared/drive.ts`: `connectedDrive(admin, coupleId)` is replaced by
  `memberDrive(admin, coupleId, userId)` (the caller's own connected row) and
  `coupleDrives(admin, coupleId)` (all connected rows).
- `drive-connect`:
  - `start`: 409 `already_connected` only when the caller has a connected Drive.
  - `disconnect`: the caller's own connected Drive; 409 `not_connected` otherwise. The
    `not_connector` code disappears (a member can no longer address the partner's Drive).
  - `quota`: `{ drives: [{ connectedBy, limit, usage }] }` for every connected Drive; a
    Drive whose access is gone is disconnected and left out; another Google failure leaves
    that Drive out too, with `failed: true` in its place so the web can tell
    "could not read" from "not connected".
- `drive-oauth-callback`: 409 only when the caller already has a connected Drive. After
  reading the Google account, if the couple's row for that account is connected by the
  partner, drop the new token without storing it and answer the new `accountInUse` text
  ("This Google account is already connected by your partner in You & Me."); otherwise
  reuse or create the row as today, with `connected_by` the caller. The token is not
  revoked: Google revokes the whole grant of that Google account for the app, which would
  end the partner's access too (found during implementation).
- `media-upload`: unchanged; its second attempt after `DriveUnavailable` now lands on the
  partner's Drive or Supabase through `reserve_media`.
- The answer schema of `quota` changes in `packages/shared/src/drive/schemas.ts`, and
  `drive.callback.accountInUse` is added to the catalogs; both copied with
  `pnpm functions:shared`.

### 3. Web

- `fetchDrives(coupleId)`: every connected row's `connected_by` (a list; undefined on
  error). `hasRoomFor`: room when any Drive is connected (the sender's photos go to one of
  them), else the quota check.
- `useStorage` holds `drives` and the per-Drive quota.
- Storage section:
  - Destination text from the rule: none ("Photos are kept in the app's storage"), one
    ("All photos go to Ana's Google Drive" / "to your Google Drive"), two ("Your photos go
    to your Google Drive. Bia's photos go to her Google Drive.").
  - "Your Google Drive": connected with its space bar and "Disconnect", or "Connect Google
    Drive".
  - "Google Drive of Bia": its space bar when connected, else "Not connected"; no actions.
  - New `web.storage.*` keys in en, pt-BR and es; the connect notice text is adjusted so it
    no longer says the partner keeps adding with their own account only (new
    `web.storage.connectBody`).

### 4. Expo app

It must keep compiling. Its `fetchDrive` uses `maybeSingle()`, which errors with two rows,
so it would show its storage screen as unknown for a couple with two Drives. It is retired,
so it is left as is; only types are regenerated.

## Risks / Trade-offs

- **Data model change** → needs the user's approval before the migration is applied
  locally or to the cloud; pgTAP tests come with it, and the migration is idempotent.
- **A photo's full size depends on its owner's Drive.** If Bia disconnects, her photos in
  her Drive show the disconnected notice to both, as today for one Drive. → The disconnect
  notice already says so.
- **Uploads during the deploy window** (new web, old database or functions) → apply the
  migration and deploy the functions before pushing the web; the old web keeps working
  with the new backend (it reads one row; with two rows its `maybeSingle` fails and it
  shows the storage section as loading, until the new web is out minutes later).
- **Real two-Drive tests need two real Google accounts** → locally the destination is
  tested with test rows and pgTAP; the couple tries two real Drives in the cloud.

## Migration Plan

1. With the user's approval: apply the migration locally, run pgTAP, `pnpm db:types`.
2. Implement functions and web; run every check.
3. With the user's approval: push the migration to the cloud, deploy `drive-connect`,
   `drive-oauth-callback` (and any function whose `_shared` copy changed), then push the
   web.

Rollback: a down migration restoring the single index needs at most one connected row per
couple; disconnect the extra rows first, then restore `drive_connections_one_active` and
the previous `reserve_media`, and redeploy the previous functions.

## Open Questions

None.
