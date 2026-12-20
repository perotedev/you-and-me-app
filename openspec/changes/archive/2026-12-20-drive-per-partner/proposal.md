# Proposal

## Why

Today a couple has one storage destination: the app's storage, or the single Google Drive
one member connected, where both members' photos go. The user wants each partner to be
able to keep the photos they send in their own Drive, while the app keeps showing every
photo together. It is part of step 4 of the web migration (couple and account), brought
forward, and it follows `web-drive-free-space`, which it extends.

## What Changes

- **Each member may connect their own Google Drive.** A couple may have none, one or two
  connected Drives, at most one per member.
- **Where a new photo goes depends on who sends it**:
  - to the sender's own connected Drive;
  - else to the partner's connected Drive;
  - else to the app's storage.
  With one Drive connected, both members' photos go to it, as today. With two, each
  member's photos go to their own Drive.
- **Every photo keeps where it was stored.** Connecting or disconnecting never moves
  existing photos. A moment can hold photos from both Drives and the app's storage, and
  the app shows them together, as it already does per photo.
- **When a Drive's access is gone during an upload**, that Drive is disconnected and the
  photo goes to the next destination in the order above.
- **Disconnecting** ends only the member's own Drive; the other member's stays.
- **The same Google account cannot be connected by both members** at the same time; the
  second gets "This Google account is already connected by Ana".
- **Settings (web)**: the storage section shows each member's Drive: "Your Google Drive"
  with Connect or Disconnect, and the partner's Drive as read-only, each with its own
  space bar from `web-drive-free-space`. The destination text explains the rule, for
  example "Your photos go to your Google Drive. Ana's photos go to her Google Drive."
- **BREAKING (data model):** the unique index "one connected Drive per couple" becomes
  "one connected Drive per member", and `reserve_media` picks the destination per sender.

Out of scope: moving photos between destinations, Google Photos, the retired Expo app
(it must still compile; its storage screen is not updated).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `couple-storage`: destination per sender, a Drive per member, connecting and
  disconnecting per member, the Drive space of each connected Drive.
- `web-preview`: the Settings storage section shows each member's Drive.

## Impact

- **Database (needs the user's approval, rule of the project):** a migration that
  replaces the `drive_connections_one_active` unique index with one on
  `(couple_id, connected_by)` for connected rows, and replaces `reserve_media` so it picks
  the sender's Drive, then the partner's, then Supabase Storage. Idempotent, with pgTAP
  tests. `pnpm db:types` afterwards.
- **Edge Functions:** `drive-connect` (`start` refused only when the caller already has a
  Drive; `disconnect` and `quota` per member; `quota` returns every connected Drive) and
  `drive-oauth-callback` (409 only when the caller already has a Drive, or the Google
  account is connected by the partner). `media-upload`'s retry already moves on when a
  Drive's access is gone. `media-view-links`, `media-file`, `media-remove`,
  `delete-account` and `purge-deleted-couples` already work per connection and per person.
- **Web:** `fetchDrive` becomes a list of connected Drives; `hasRoomFor` and the storage
  section follow.
- **RLS:** unchanged. `drive_connections` stays member-read-only; the new index and
  function run as today. The pgTAP tests cover a non-member and the partner.
- **Cost:** none new in the app. Each partner's Drive holds their own photos, so the space
  used is split between two Google accounts.
- **Privacy:** each member's full-size photos live in the Drive of the person who sent
  them (or the partner's when they have none); both members still see every photo through
  the app, as today. Each Drive's space is visible to both members.

## Follow-ups

Found during implementation, out of scope here:

- `supabase/functions/media-complete/index.ts` fails `deno check` (TS2345:
  `MediaCompleteResponse` is not assignable to `Record<string, unknown>` in `reply`). It
  predates this change and the deployed function runs; the type of `reply` or the call
  needs fixing.
- A pgTAP test that lists restorable spaces oldest first ("the restorable older space and
  the current one are listed, oldest first") failed once and passed on the next run
  without changes: its ordering looks timing-dependent.
- The retired Expo app's `fetchDrive` uses `maybeSingle()`, so it shows its storage screen
  as unknown for a couple with two Drives (accepted in the design).
