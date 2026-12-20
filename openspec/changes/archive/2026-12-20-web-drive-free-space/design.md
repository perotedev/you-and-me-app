# Design

## Context

- `web-storage-and-drive` added the Settings storage section: destination, app storage bar,
  connect and disconnect, read again when the tab comes back.
- `drive-connect` (JWT verified, caller's own couple through `couple_members`) has the
  actions `start` and `disconnect`; its request schema is `driveConnectRequestSchema` in
  `packages/shared/src/drive/schemas.ts`, copied to the functions by `pnpm functions:shared`.
- `_shared/drive.ts` has `connectedDrive(admin, coupleId)` and `accessToken(admin, id)`,
  which refreshes the token and, on `invalid_grant` or a missing token, marks the
  connection disconnected and throws `DriveUnavailable`. `googleAccount(token)` already
  calls `about` with the `drive.file` scope, so `about` is reachable with it.
- `formatBytes` (shared) knows only kB and MB, in binary units.

## Goals / Non-Goals

**Goals:** show the connected Drive's space to both members, with no new scope and no
token on the device.

**Non-Goals:** per-partner Drives (next change), caching the figure on the server,
warning when the Drive is nearly full.

## Decisions

### 1. A `quota` action on `drive-connect`

`{ action: 'quota' }` answers `{ connected: false }` with no Drive, or
`{ connected: true, limit: number | null, usage: number }` (bytes; `limit` null when the
account is unlimited). It uses `connectedDrive`, then `accessToken`, then
`GET https://www.googleapis.com/drive/v3/about?fields=storageQuota(limit,usage)`, and parses
the strings Google returns into numbers. `DriveUnavailable` answers 409
`drive_unavailable` (the connection is now disconnected); any other Google failure answers
502 `generic`. The answer schema `driveQuotaResponseSchema` sits next to it in
`packages/shared/src/drive/schemas.ts` and is copied with `pnpm functions:shared`, so both
sides parse the same shape.

Alternatives: a new function (more deploy surface for one call), or reading the quota in
the OAuth callback and storing it (stale, and a new column).

### 2. The web section

`fetchDriveQuota()` in `web/src/media/drive.ts` calls the action through `invoke`.
`useStorage` reads it with the status and usage, only when a Drive is connected, and
keeps the last value on a failed read; a `drive_unavailable` answer triggers one more
status read so the section falls back to the app's storage. The section shows, under the
destination:

- "Your Google Drive: 3.2 GB of 15 GB used" or "Google Drive of Ana: …"
  (`web.storage.driveUsage` / `web.storage.driveUsageYou`), or without a limit
  "Google Drive of Ana: 3.2 GB used" (`web.storage.driveUsed*`).
- A bar with the same `role="progressbar"` pattern as the app storage bar, only when there
  is a limit.
- A short note, `web.storage.driveShared`: "Shared with Gmail and Google Photos in that
  Google account."
- A skeleton while loading.

### 3. `formatBytes` up to TB

Add GB and TB with the same binary steps and the same fraction rule (one decimal under
10). Unit tests for 15 GiB, 3.2 GiB and 2 TiB in en and pt-BR.

## Risks / Trade-offs

- **The partner sees the connecting member's Google totals.** → It is only two numbers,
  and the connect notice already says photos go to that person's Drive. Showing it to
  both is an assumption the user confirms when reviewing this plan.
- **Google answers slowly.** → The bar has its own skeleton; the rest of the section does
  not wait for it.
- **Real Google calls cannot be made locally without a real connection.** → Unit tests
  cover the parsing and the answers; the action's no-Drive and not-member paths are
  checked locally; the user checks the real figure in the cloud with their Drive.

## Migration Plan

Deploy `drive-connect` to the cloud first (the web treats an unknown action's 400 as "no
figure"), then push the web. Rollback: redeploy the previous function and revert the web
commit.

## Open Questions

None.
