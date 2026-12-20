# Tasks

## 1. Database

- [x] 1.1 With the user's approval (data model function change, already decided in the proposal): migration `leave_disconnects_drive` (idempotent `create or replace`) replacing `leave_couple_as` with the same body plus `drive_disconnect` for each of the leaver's connected Drives in that couple; grants unchanged. Apply locally and re-apply to confirm idempotence.
- [x] 1.2 pgTAP `leave_disconnects_drive.test.sql`: Bia with her own Drive leaves → her connection is disconnected and its token gone, Ana's Drive stays connected, and `reserve_media` for Ana's photo picks Ana's Drive (or Supabase when Ana has none), never Bia's; Bia without a Drive leaves → Ana's Drive untouched; the last member with a Drive leaves → the space is marked deleted and the Drive disconnected; a non-member cannot make a member leave and nothing changes. The existing leave, reinvite, couple deletion, account deletion and Drive tests still pass (`pnpm supabase test db`).
- [x] 1.3 `pnpm db:types` (no signature change expected); typecheck passes in web and the Expo app.

## 2. Web

- [x] 2.1 `leaveCouple(coupleId)` in `apps/web/src/couple/` calling `leave_couple`, with unit tests for success, `not_member` and other errors.
- [x] 2.2 Texts in en, pt-BR and es: `couple.leave.bodyPartner` says the partner keeps the space and can invite them back; new `couple.leave.drive`; `web.settings.inApp.items` lists only reminders on the device.
- [x] 2.3 "Our space": "Leave the couple" button and `ConfirmDialog` (partner/last body, Drive note when the member has their own Drive, leave/leave-and-delete label, busy state, errors kept in the dialog). On confirm: disconnect the member's own Drive first when they have one (stop on failure, go on when already disconnected), then `leaveCouple`, then a full load of `/`.
- [x] 2.4 Verify in the browser with local accounts: Bia (with a test Drive row) leaves Ana's space → onboarding, her row disconnected, Ana's Settings shows Bia's Drive gone and the "invite back" path; Ana alone leaves → onboarding with "restore", restore brings the space back; cancel and Esc change nothing; a failed leave (stubbed) keeps the dialog with an error; "Coming soon" lists only reminders. Clean up the test data.

## 3. Checks and release

- [x] 3.1 Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check`, `pnpm --filter web build`, `pnpm supabase test db` and `node scripts/check-secrets.mjs --all`, and confirm they pass.
- [x] 3.2 With the user's approval: push the migration to the cloud, then commit and push the web and verify the Cloudflare Pages deploy. The user checks the leave confirmation texts on the web (cancelling, without leaving their real space).
