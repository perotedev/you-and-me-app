# Tasks: couple-space-and-invite

Prerequisites: `auth-google-and-email` archived; Docker running for the local stack; the
dependency `@react-native-community/datetimepicker` approved with this proposal.

## 1. Database

- [x] 1.1 Write `supabase/migrations/<timestamp>_couples.sql` (design, Data Model): the four tables, indexes, RLS, `revoke all` plus the grants in the table, `is_couple_member`, the `profiles_select_partner` policy and `set_updated_at` on `couples`, all idempotent; verify that `pnpm supabase db reset` applies it and that running the file again only prints notices
- [x] 1.2 Add the write functions `create_couple`, `update_couple`, `create_invite`, `cancel_invite`, `accept_invite` and `leave_couple` (design, the functions table: row locks, code generation and hashing, attempt and invite limits, fixed error codes) to the same migration, executable only by `authenticated`; verify with `pnpm supabase db reset`
- [x] 1.3 Write `supabase/tests/couples.test.sql` (pgTAP) for couples and membership: create, second couple refused, invalid name and future date refused, members read couple and members, a non-member and `anon` read nothing and cannot rename, insert, update or delete anything, direct writes refused for members too, edit by either member, partner leaves (keeps space, loses access, no new invite), last member leaves (couple and invites gone); verify that `pnpm supabase test db` passes and `rls_enabled` still passes
- [x] 1.4 Write `supabase/tests/couple_invites.test.sql` (pgTAP) for invites and profiles: create returns a code of the right shape, `code_hash` not selectable, new invite replaces the old, accept in any case and with or without `-`, used/cancelled/expired/replaced refused, third member and member-of-another-couple refused, inviter cannot accept, 10 failures then refused even with a valid code, 11th invite in 24 h refused, e-mail erased on accept and cancel, non-member cannot create or cancel, partner reads the profile but cannot update it, former partner and non-partner cannot read it; verify that `pnpm supabase test db` passes
- [x] 1.5 Regenerate the types with `pnpm db:types`; verify that the tables and functions appear in `database.types.ts` and that `pnpm typecheck` passes

## 2. Shared logic

- [x] 2.1 Add `coupleDetailsSchema` (name 1–80 trimmed, `startedOn` `YYYY-MM-DD` not after today), `inviteCodeSchema` (normalizes case, spaces and `-`; 8 symbols from the code alphabet), `inviteEmailSchema` and `sendInviteSchema` to `shared` with i18n keys as messages, plus `formatInviteCode` (`XXXX-XXXX`) and `daysTogether(startedOn, today)`, with Vitest tests including leap years and today's date; verify that `pnpm --filter shared test` passes
- [x] 2.2 Add `coupleErrorKey(code)` for the function error codes with a generic fallback, with tests; verify that the tests pass
- [x] 2.3 Add the `onboarding`, `couple`, `invite`, `home` (days together, plural) and `email.invite` catalog groups to `en.json`, `pt-BR.json` and `es.json`; verify that the catalog parity test passes

## 3. Invite e-mail function

- [x] 3.1 Write `supabase/functions/send-invite/index.ts` (design, decisions 6 and 7): JWT check, Zod validation, link-origin allow list, `create_invite` as the caller, e-mail rendered from the shared catalogs, Resend or Mailpit delivery, no logging of code, link or address; resolve the Open Question on bundling shared files (fall back to `_shared` with a Vitest equality check); add `supabase/functions/env.example` with the variable names only (not `.env.example`: the secret scan blocks every `supabase/functions/.env*` path); verify that `pnpm supabase functions serve` starts it and `pnpm check:secrets` passes
- [x] 3.2 Verify the function locally: a member's call delivers an e-mail to Mailpit in pt-BR and es with code, link, inviter name, couple name and expiry; no token, a non-member, an invalid address, a foreign link origin and a couple with a partner are refused with the right status and no e-mail (if Mailpit is unreachable from the edge runtime, use the `INVITE_DRY_RUN` fallback from the design)

## 4. App: state and routes

- [x] 4.1 Extend `AuthProvider` with the couple (members' profiles and the pending invite) published together with session and profile, `refreshCouple()`, and a refresh when the app returns to the foreground (design, decision 4); verify that `pnpm --filter app typecheck` passes
- [x] 4.2 Add the `onboarding` routes (`index`, `create`, `join`) and the `invite/[code]` route with the pending-code storage, and update the guards and `redirectTo` for the four states (design, decisions 4 and 5); verify on web that a signed-in person without a couple lands on onboarding and a member lands on home, and that `/invite/<code>` opened while signed out survives sign-in and the name step

## 5. App: screens

- [x] 5.1 Build the create-space screen with name and start date (date picker; future dates blocked) after installing `@react-native-community/datetimepicker`; verify on web against the local stack that invalid input is refused and that creating a space opens home with the couple name
- [x] 5.2 Build the join screen (code field pre-filled from a pending link, error messages for invalid invite, already in a couple and too many attempts); verify on web with two local accounts that the partner joins with a lower-case code without the separator and both see each other
- [x] 5.3 Build the invite panel (shown on home while waiting for the partner and in Settings): create, show the code once with the link and expiry, share, send by e-mail, cancel, pending status with the e-mail address; verify on web that the e-mail reaches Mailpit, that a new invite invalidates the old code and that cancelling works
- [x] 5.4 Build the home summary (couple name, partner name and photo, days together with plurals in en, pt-BR and es) and the Settings Couple section (edit name and date, partner, leave with the two confirmation texts); verify on web that an edit by one member shows for the other after a reload, that a partner leaving keeps the space for the other without an invite option, and that the last member leaving deletes the space and returns to onboarding

## 6. Cloud and devices

- [x] 6.1 With the user: `pnpm supabase db push --remote`, then the user sets `RESEND_API_KEY`, `INVITE_FROM` and `INVITE_LINK_ORIGINS` as secrets and deploys `send-invite`; verify the tables, policies and functions in the cloud with a read-only query and that the function answers 401 without a token
- [x] 6.2 Document in the README the Edge Function setup (local `.env`, Mailpit, cloud secrets and deploy); verify by following it from a clean `supabase/functions/.env`
- [x] 6.3 Walk through the specs on two devices against the cloud (the user's phone and the partner's, or a phone and the web): create the space, invite by e-mail to an Outlook address and by share, join with the typed code, days together, edit by the other member, cancel and replace an invite, partner leaves; verify that all behave as described and that `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm supabase test db` pass

## Workflow follow-up

- Archive the change after review; `couple-space` and `couple-invite` become main specs and
  `user-profile` gets the new "Profile privacy".
- Follow-ups recorded in the proposal: invite links opening the app from e-mail on phones
  (development build and a hosted invite page), account deletion.
