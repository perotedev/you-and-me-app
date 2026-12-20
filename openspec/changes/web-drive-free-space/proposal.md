# Proposal

## Why

The web Settings storage section shows how much of the app's storage the couple uses, but
with a Google Drive connected the photos go to that Drive and nobody can see how much room
is left there. The user asked for the same kind of bar for the Drive. It is part of step 4
of the web migration (couple and account), brought forward.

## What Changes

- **Drive space in the storage section**, when a Drive is connected: a second bar and
  sentence, "Google Drive of Ana: 3.2 GB of 15 GB used", or "Your Google Drive: …" for
  the member who connected it. When the Google account has no limit, only the used space
  is shown. The figure is the whole Google account (Drive, Gmail and Google Photos share
  it), and the text says so.
- **Both members see it**, because both members' photos go to that Drive.
- **Read through the server**: `drive-connect` gains a `quota` action that asks Google for
  the Drive's limit and usage with the connection's existing token and the existing
  `drive.file` scope. Tokens never leave the server.
- When Google cannot be reached or the access was revoked, the bar is not shown; a revoked
  access ends the connection as it already does elsewhere.
- `formatBytes` learns gigabytes and terabytes, so 15 GB does not read "15360 MB".

Out of scope: connecting both partners' Drives (`drive-per-partner`, next), Google Photos,
and freeing space in the Drive.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-preview`: the "Storage in Settings" requirement shows the Drive's space.
- `couple-storage`: members can read the connected Drive's space through the server.

## Impact

- `supabase/functions/drive-connect` and `_shared/drive.ts`: the `quota` action and a
  `driveQuota(token)` helper (`about?fields=storageQuota(limit,usage)`).
- `packages/shared`: the quota answer schema, `formatBytes` up to terabytes with tests,
  new texts in en, pt-BR and es.
- `apps/web`: the second bar in the storage section.
- Backend deploy: `drive-connect` is redeployed to the cloud (needs the user's approval).
- RLS: unchanged; the function checks membership with the service role, as it does today.
- Scope: unchanged (`drive.file`). Cost: one Google API call when Settings opens or the
  tab comes back, within Google's free quota.
- Privacy: shows the connecting member's Google storage totals to their partner; no file
  names or other Google data are read, and nothing is stored.
