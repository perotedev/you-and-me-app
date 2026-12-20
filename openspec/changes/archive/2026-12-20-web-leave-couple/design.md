# Design: web-leave-couple

## Context

- `public.leave_couple(couple_id)` (security definer, member check) calls
  `public.leave_couple_as(couple_id, user_id)` (migration `20261214130000_account_deletion`),
  which removes the membership and either marks the space deleted (last member, 24-hour
  restore) or records the former partner. `prepare_account_deletion` uses the same
  function, then `delete-account` calls `disconnectPersonDrives`, which revokes at Google
  and calls `drive_disconnect`.
- `public.drive_disconnect(connection_id)` (service role only) marks a connection
  disconnected and calls `drive_forget_token` (deletes the Vault secret).
- Since drive-per-partner, `reserve_media` picks the sender's Drive, else any other
  connected Drive of the couple. A connection made by a member who left stays
  `connected` today, so it can still receive the remaining member's photos.
- The web Settings page (`apps/web/src/pages/SettingsPage.tsx`) has `SpaceSection` (name
  and "Together since") and the account section with `ConfirmDialog`. `drive-connect`
  `disconnect` already disconnects the caller's own Drive (revoking it at Google);
  `fetchDrives` lists who has a Drive. The Expo app has the leave texts
  `couple.leave.*` and calls `leave_couple`.

## Goals / Non-Goals

**Goals:**
- Leave the couple from web Settings with the right confirmation text.
- After any leave (web, Expo, account deletion), the leaver's Drive no longer serves the
  space and no token of theirs is kept.

**Non-Goals:**
- Moving or copying photos out of the leaver's Drive.
- Changing restore, purge or account deletion beyond what `leave_couple_as` now does.

## Decisions

1. **Database safety net in `leave_couple_as`.** A migration `leave_disconnects_drive`
   (idempotent `create or replace`) keeps the function's body and, after deleting the
   membership, runs `perform public.drive_disconnect(c.id)` for each connection of that
   couple with `connected_by = user_id` and `status = 'connected'`. Grants stay as they
   are (no client grant on `leave_couple_as`, `leave_couple` to `authenticated`).
   Data model: unchanged — same tables, columns, indexes and policies.
   *Alternative:* only disconnect from the web; rejected because the Expo app and any
   other caller would keep the old behavior.

2. **Revoke at Google from the web first.** The database cannot call Google, and once it
   forgets the token nothing can revoke it. So the web, when the member has their own
   Drive (`fetchDrives` lists them as `connectedBy`), calls `disconnectDrive()`
   (`drive-connect` `disconnect`) before `leave_couple`. If that call fails, nothing else
   happens and the dialog shows the error, so the member can retry. If the Drive was
   already disconnected meanwhile (`not_connected`), leaving goes on.
   *Trade-off:* if the Drive disconnect succeeds and then `leave_couple` fails, the member
   stays in the space with their Drive disconnected; the dialog says leaving failed and
   they can reconnect the Drive. Rare, and it never leaves a token behind.

3. **Leaving on the web.** `leaveCouple(coupleId)` in `apps/web/src/couple/` calls the
   RPC and maps `not_member` to `couple.errors.notMember` and any other error to
   `couple.errors.generic`. On success
   the page does a full load of `/` (as account deletion does), which drops the couple's
   cached data and shows onboarding, where a last member sees "restore".

4. **UI.** In `SpaceSection`, below the form, a text button "Leave the couple"
   (`couple.leave.button`) opens `ConfirmDialog`: title `couple.leave.title`, body
   `couple.leave.bodyPartner` (partner's name) or `couple.leave.bodyLast`, plus
   `couple.leave.drive` when the member has a Drive; confirm `couple.leave.confirm` or
   `couple.leave.confirmDelete`; cancel `account.cancel`; errors from `couple.errors.*`
   (a failed Drive disconnect shows `couple.errors.generic`). The dialog stays open and busy while leaving.

5. **Texts.** Change `couple.leave.bodyPartner` in en, pt-BR and es so it says the partner
   keeps the space and can invite them back. Add `couple.leave.drive`. Change `web.settings.inApp.items` to "Reminders on the device."
   in the three languages.

## Risks / Trade-offs

- **Partner loses full-size photos kept in the leaver's Drive:** they show thumbnails and
  the disconnected notice, as with any disconnected Drive. This follows the user's
  decision and is said in the confirmation.
- **Expo app leaving** gets the database disconnect without the Google revocation (token
  deleted, grant left in the person's Google account until they remove it). The Expo app
  is being retired; accepted.
- **Migration on a live function:** `leave_couple_as` is replaced in place; existing
  pgTAP tests for leaving, re-inviting, deletion and account deletion must still pass.
