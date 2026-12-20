# Proposal

## Why

Since `web-photos`, the web uploads photos to the couple's Google Drive when one is
connected, but the web has no way to connect or disconnect a Drive, or to see where photos
are kept and how much of the app's storage they use. Settings still lists Google Drive as
"Coming soon to the web". This is part of step 4 of the web migration (couple and account),
brought forward at the user's request, before step 3 (search).

## What Changes

- **"Storage" section in Settings**, after "Our space":
  - Where new photos go, as the app says it: the app's storage, "your Google Drive", or
    the partner's Google Drive by name.
  - The space the couple's photos use in the app's storage against its quota, as text and
    a bar ("12 MB of 50 MB used with photos"). It stays shown with a Drive connected,
    because photos sent before the connection stay in the app's storage.
  - **Connect Google Drive**, when none is connected: the app's notice (photos go to a
    "You & Me" folder in your Drive; the partner keeps adding with their own account;
    photos already in the app stay where they are), then Google's consent page in a new
    tab. The section shows "Finish on Google's page, then come back here" and reads the
    status again when the person comes back to the tab.
  - **Disconnect Google Drive**, only for the member who connected it, after the app's
    confirmation.
  - The app's error texts: could not connect, could not disconnect, a Drive is already
    connected.
- **"Coming soon to the web"** lists only leaving the couple and reminders on the device.
- The profile stays the first section of Settings.

Out of scope: leaving the couple, reminders on the device, moving existing photos between
the app's storage and a Drive, and search (step 3, next).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-preview`: the Settings requirement gains the storage section and its list of what
  is missing changes; a new requirement describes the storage section on the web.

The rules of the destination, connecting and disconnecting stay in `couple-storage`,
unchanged.

## Impact

- `apps/web`: a storage section in Settings, small actions for the Drive status, usage,
  connect and disconnect, and a refresh when the tab comes back to the front.
- `packages/shared`: existing texts (`drive.storage.*`, `moments.usage`), `formatBytes`
  and `SUPABASE_STORAGE_QUOTA_BYTES`; new keys only for the usage bar's label and the
  changed "Coming soon to the web" list, in en, pt-BR and es.
- Backend: no change. `drive-connect` (start, disconnect) verifies the JWT and membership
  and refuses a second Drive and a disconnect by the other member; `drive-oauth-callback`
  trusts only its signed, 15-minute state; `media_usage` checks membership. The OAuth
  scope stays `drive.file`, and the sign-in scopes do not change. The Google secrets are
  already set in the cloud project.
- RLS: unchanged; `drive_connections` is read through its existing member-only select
  policy. Its tokens are in Vault, never in the table, and the web reads only who
  connected the Drive.
- Cost: none new; one usage query and one status query when Settings opens or the tab
  comes back.
- Privacy: Google tokens stay on the server, as in the app; the web stores nothing new.
