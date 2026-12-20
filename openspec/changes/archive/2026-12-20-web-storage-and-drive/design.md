# Design

## Context

- **Backend (unchanged, already in the cloud):**
  - `drive-connect` takes `{ action: 'start' }` or `{ action: 'disconnect' }`. It verifies
    the JWT and always acts on the caller's own couple. `start` answers `{ url }` for
    Google's consent page (scope `drive.file`, signed 15-minute state) or 409
    `already_connected`. `disconnect` answers `{ disconnected: true }`, 409
    `not_connected` or 403 `not_connector`.
  - `drive-oauth-callback` finishes the connection and answers a short plain-text page in
    the person's language. It does not redirect back to the app.
  - `media_usage(target)` returns the bytes the couple uses in Supabase Storage, for
    members only. `drive_connections` can be selected by members only; tokens live in
    Vault.
  - The cloud project already has `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and
    `MEDIA_LINK_SECRET`.
- **Expo app (`apps/app/src/media`):** `drive.ts` (`fetchDrive`, `useCoupleDrive`,
  `startDriveConnection`, `disconnectDrive`), `StorageSettings.tsx`, `StorageSummary.tsx`,
  `useStorageLabel.ts`, `usage.ts`. Texts in `drive.storage.*` and `moments.usage`.
- **Web today:** `media/upload.ts` already has `invoke<T>` (maps `{ error: code }` to
  `StorageError`) and `hasRoomFor`, which reads `drive_connections` and `media_usage`
  itself. Settings has the profile, "Our space", the Home counter, language, appearance,
  celebrations, install, notifications, "Coming soon to the web" and the account.
  `useCoupleData` reloads when the tab comes back to the front.

## Goals / Non-Goals

**Goals:**

- A storage section in Settings with the destination, the usage and Drive
  connect/disconnect, behaving like the app.
- Nothing new on the server.

**Non-Goals:**

- Moving photos between the app's storage and a Drive.
- Showing the Drive's own free space (Google enforces it).
- A return page that sends the person back to the app.

## Decisions

### 1. Drive and usage reads in `web/src/media/drive.ts`

Ported from the app: `fetchDrive(coupleId)` (`connected_by` of the connected row; null
when none; undefined on error) and `fetchUsage(coupleId)` (`media_usage`). `hasRoomFor`
in `upload.ts` uses them instead of its own queries, so there is one place to read both.
`startDriveConnection()` and `disconnectDrive()` call `drive-connect` through the existing
`invoke`, so failures are `StorageError` with the server's code.

### 2. Opening Google's page without a popup blocker

Browsers, Safari on the iPhone above all, block `window.open` called after an `await`.
The "Continue on Google" click opens a blank tab at once (`window.open('', '_blank')`),
then sets its `location` to the URL when `drive-connect` answers, and clears its
`opener`. If the start fails, the blank tab is closed and the error shown. If the browser
gave no tab, the page itself goes to Google (`location.assign`); the person comes back
with the browser's Back button, and Settings reads the status again when it loads.

Alternative considered: navigating the same tab every time. It loses the "finish there
and come back" flow the app has, and in the installed app it leaves the app's window on a
plain-text page.

### 3. Reading the status again

A `useStorage(coupleId)` hook holds `{ drive, usage }` (undefined while loading) and reads
both when Settings opens, after connect or disconnect, and when the tab comes back to the
front (`visibilitychange` and `focus`, as `useCoupleData` does). A failed read keeps the
last value shown. After "Continue on Google" the section shows `drive.storage.connectWaiting`
until the status changes or the page reloads.

### 4. The section

`StorageSection` in `web/src/pages/SettingsPage.tsx` (or its own file if Settings grows
past reading), third, after "Our space":

- Title `drive.storage.title`.
- Destination: `drive.storage.app`, `drive.storage.driveYou`, or `drive.storage.drive`
  with the partner's name (`drive.storage.someone` when the name is unknown), as
  `useStorageLabel` in the app.
- Usage: `moments.usage` with `formatBytes` in the person's locale, and a bar
  (`role="progressbar"`, `aria-valuemin` 0, `aria-valuemax` the quota, `aria-valuenow`
  the bytes, `aria-valuetext` the same sentence), filled up to 100%, in the palette's
  accent colour. A new key `web.storage.usageLabel` ("Space used in the app") names it.
- Skeletons while the status or the usage loads, never a wrong value.
- "Connect Google Drive" (`btn-soft`) when no Drive is connected; `ConfirmDialog` with
  `connectTitle`, `connectBody`, `connectConfirm`, `cancel`.
- "Disconnect Google Drive" (link style) only when the caller connected it;
  `ConfirmDialog` with `disconnectTitle`, `disconnectBody`, `disconnectConfirm`.
- Errors inside the dialog: `errors.alreadyConnected` for `already_connected`,
  `errors.connect` otherwise; `errors.disconnect` for any disconnect failure. A dialog
  stays open on failure.

### 5. "Coming soon to the web"

`web.settings.inApp.items` becomes "Leaving the couple and celebration reminders on the
device." in en, pt-BR and es.

## Risks / Trade-offs

- **The real Google consent can only be tried in the cloud** with a real account, and
  OAuth grants are the user's to give. → Locally, the connected and disconnected states
  are made with test rows (a connection row for Ana with no token, which `disconnect`
  accepts), and `start` is checked to answer a Google URL; the user tries the real
  connection after the deploy.
- **Google's OAuth client must list the cloud callback URL.** It already does if the
  app's connection worked in the cloud. → The user's real connection after the deploy
  confirms it; if Google shows a redirect error, the user adds the URL in Google Cloud.
- **The callback page does not send the person back.** → The section says to come back,
  and reads the status when the tab returns.
- **A stale status if two members act at once.** → The server refuses a second Drive with
  `already_connected`, shown in the dialog, and the status is read again.

## Migration Plan

Web-only. Deploy by push to `main` (Cloudflare Pages). Rollback: revert the commit.

## Open Questions

None.
