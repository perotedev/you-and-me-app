# Tasks

## 1. Database

- [x] 1.1 Migration: `leave_couple_as(couple_id, user_id)` with `leave_couple` calling it, `prepare_account_deletion(user_id)`, `purge_couple(couple_id, immediate default false)` replacing the one-argument version, grants for `service_role` only (design decisions 1–2); verify it applies twice and the existing pgTAP tests still pass
- [x] 1.2 pgTAP `account_deletion.test.sql`: partner stays (membership gone, `former_partner_id` set, content kept), last member (space marked and listed), an older restorable space listed, a second call lists the same spaces, `immediate` purge of a listed space removes its rows, `immediate` refuses a space with a member or not deleted, deleting the auth user afterwards keeps the partner's rows with null authorship, functions not callable by `anon` or `authenticated`; verify `pnpm supabase test db` passes
- [x] 1.3 Regenerate database types with `pnpm db:types`; verify `pnpm typecheck` passes

## 2. Edge Function

- [x] 2.1 Zod schema `deleteAccountRequestSchema` (`{ confirm: true }`) in `packages/shared` and `_shared`, with unit tests; `matchesConfirmWord(input, word)` in `packages/shared` with tests (trim, case, wrong word, empty)
- [x] 2.2 Move the page-by-page folder removal to `_shared/storage.ts` and use it in `purge-deleted-couples`; verify the purge still removes an expired space's files locally
- [x] 2.3 `delete-account` (decision 3); verify locally: 401 without a session, 400 without `{ confirm: true }`, a last member loses account, profile, avatar files, space rows and media files; with a partner, the partner keeps the space and content; a restorable older space is purged; another account is untouched

## 3. App

- [x] 3.1 Translation keys (`account.delete.*`, `account.deleted`, `account.errors.deleteFailed`) in en, pt-BR and es; verify the parity test passes
- [x] 3.2 `DeleteAccountDialog` and the "Delete account" entry in Settings, local sign-out and the sign-in notice (decision 4); verify on web: the button stays disabled until the word matches, cancel keeps the account, deleting as last member and as a partner lands on sign-in with the notice, signing in again with the same e-mail starts a new account

## 4. Cloud and devices

- [x] 4.1 With the user: `pnpm supabase db push --remote`, deploy `delete-account` and redeploy `purge-deleted-couples`; verify with read-only queries the functions and grants
- [x] 4.2 Walk through on a phone against the cloud with a test account: delete it as last member and as a partner; confirm with read-only queries that its rows and files are gone; verify that `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check` and `pnpm supabase test db` pass
