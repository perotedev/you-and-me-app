# Proposal

## Why

Each couple has 50 MB of Supabase Storage for photos, enough for about a hundred. The
project's whole free tier is 1 GB. A couple's story needs far more room.

The roadmap (change 6) and the architecture decisions in `openspec/config.yaml` already set
the direction:
- one partner connects their own Google Drive with the narrow `drive.file` scope;
- that Drive becomes the couple's storage, for uploads from both partners;
- no Google token ever reaches a device.

Change 5 built storage behind a couple-level, session-based `StorageProvider` and the
`media.storage_provider` column so that Drive could be added now.

This is roadmap phase change 6 (`google-drive-storage`). It runs after the interstitial
changes `couple-space-deletion-grace` and `account-deletion`, which it also extends.

## What Changes

- **Connecting a Drive.**
  - In Settings, a member of a couple can choose "Connect Google Drive". Google asks only
    for access to files the app creates (`drive.file`).
  - The app creates a "You & Me" folder in that person's Drive.
  - From then on, the full-size photos of both partners go to that folder. Each partner
    keeps their own account; only the one who connected needs Google.
- **Thumbnails stay in Supabase Storage.** The timeline loads fast and still works when the
  Drive is not reachable. In Drive mode the quota counts only thumbnails. The moments
  screen shows the couple's storage ("Google Drive of Ana", or the Supabase space used).
- **Existing photos stay where they are.** Each photo remembers where it is stored. Photos
  already in Supabase are not moved.
- **Uploads.** The server opens a Drive upload session in the connected partner's name, and
  the device sends the bytes straight to Google. The server then checks the file (it
  exists in the app folder, has the reserved size and is a JPEG) before marking the photo
  ready.
- **Viewing a full-size photo stored in Drive.** It goes through an app link that expires
  within an hour. The server fetches the file from Drive for members only. Sharing a photo
  keeps working the same way.
- **Disconnecting.** The person who connected can disconnect the Drive in Settings. Access
  can also end when they revoke it in their Google account or delete their app account.
  - The photos stay in their Drive, but the app shows "Photo kept in a disconnected Google
    Drive" in place of the full photo. Thumbnails still show.
  - New uploads go to Supabase Storage again.
  - Reconnecting the same Google account makes those photos available again.
- **Deleting.**
  - Deleting a photo, purging a deleted space or deleting an account also deletes the
    Drive files when the Drive is still connected.
  - When it is not connected, the files stay in that person's Drive. Only that person can
    reach them.

Out of scope:
- videos (their own later change);
- moving existing photos between Supabase and Drive;
- choosing another Drive folder;
- the Google Picker;
- more than one Drive per couple at a time;
- a native Google sign-in or development build: the connect flow is a browser page that
  works in Expo Go.

## Capabilities

### New Capabilities
- `couple-storage`: where a couple's photos are stored, plus connecting, disconnecting and
  reconnecting a Google Drive and what members see in each state.

### Modified Capabilities
- `moment-photos`: "Private photo storage", "Storage quota" and "Viewing and deleting
  photos" cover Drive storage, the thumbnail-only quota in Drive mode and photos in a
  disconnected Drive.

## Impact

- **Database:**
  - a new `drive_connections` table (couple, who connected, Google account id, folder id,
    status) with RLS by couple;
  - `media.drive_connection_id`;
  - refresh tokens in Supabase Vault, reachable only through service-role functions;
  - `media_usage` counts only thumbnails for Drive photos;
  - pgTAP tests.
- **Edge Functions:**
  - new: `drive-connect` (start, status, disconnect), `drive-oauth-callback` (Google
    redirect, no user JWT, signed state), `media-view-links` and `media-file` (time-limited
    signed links that stream Drive files) and `media-remove`;
  - changed: `media-upload`, `media-complete`, `purge-deleted-couples` and
    `delete-account`.
- **App:**
  - a Settings "Storage" section;
  - a Drive provider behind `StorageProvider`;
  - the unavailable-photo placeholder;
  - translations in en, pt-BR and es.
- **External setup (user):**
  - the Google Cloud Web client gets the callback redirect URIs and the Drive API;
  - the consent screen is published "In production", because in "Testing" refresh tokens
    expire after 7 days (`drive.file` is a non-sensitive scope, so no Google verification
    is needed);
  - new function secrets: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and
    `MEDIA_LINK_SECRET`.
- **OAuth scope:** adds `drive.file`, requested only by the person who taps "Connect
  Google Drive". Sign-in scopes are unchanged.
- **RLS:**
  - members read their couple's connection without any token;
  - tokens are never readable by clients;
  - Drive files are reached only through server checks of couple membership.
- **Cost:**
  - Supabase Storage use drops to thumbnails;
  - full-size Drive photos are streamed through an Edge Function and count toward the
    5 GB monthly bandwidth, which is fine for the pilot (about 2,500 full-size views);
  - Google Drive API calls are free.
- **Privacy:**
  - the app can see only the files it created in that Drive;
  - photos live in a partner's personal Drive, where that partner, as the Drive owner, can
    see, move or delete them outside the app;
  - this is stated on the connect screen.
- **Dependencies:** none new. It uses `expo-web-browser`, which is already installed, and
  `fetch` to Google APIs in the functions.
