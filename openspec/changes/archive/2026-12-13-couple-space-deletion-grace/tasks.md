# Tasks

## 1. Database

- [x] 1.1 Migration: `deleted_at` / `deleted_by` with check and index, the soft-delete `leave_couple`, `accept_invite` refusing deleted spaces, `restore_couple`, `my_deleted_couple` (design decisions 1–2); verify it applies twice
- [x] 1.2 Migration part: `expired_deleted_couples`, `purge_couple` for `service_role` only, `pg_cron` and `pg_net`, the hourly job reading Vault and doing nothing without it (decisions 3, 5); verify it applies twice
- [x] 1.3 Update pgTAP tests that expected immediate deletion (couples, chapters, milestones, moments, media) so the rows stay hidden after leaving and disappear after `purge_couple`; verify `pnpm supabase test db` passes
- [x] 1.4 pgTAP `couple_deletion.test.sql`: last member marks deleted, partner-leaves unchanged, invites refused, restore by the deleter within 24 h, refused for others, after 24 h and when already in a couple, `my_deleted_couple`, expired listing, purge only expired memberless spaces, purge functions not callable by clients; verify `pnpm supabase test db` passes
- [x] 1.5 Regenerate database types with `pnpm db:types`; verify `pnpm typecheck` passes

## 2. Edge Function

- [x] 2.1 `purge-deleted-couples` (decisions 4–5): secret check, files of each expired space removed page by page, then `purge_couple`; verify locally: 401 without or with a wrong secret, a space deleted more than 24 h ago (set back in SQL) loses its rows and bucket files, a recent one and a space with a member are kept
- [x] 2.2 README: the function secret, the Vault entries and how to check cron runs; `env.example` gets `PURGE_SECRET` with a placeholder; verify the secret scan passes

## 3. App

- [x] 3.1 Translation keys (restore card, 24-hour leave text, new errors) in en, pt-BR and es; verify the parity test passes
- [x] 3.2 Onboarding restore card and the new leave confirmation (decision 6); verify on web: leave as last member, see the card, restore and find chapters, moments and photos back; a space set back beyond 24 h shows no card

## 4. Cloud and devices

- [x] 4.1 With the user: `pnpm supabase db push --remote`, deploy the function with `PURGE_SECRET`, set the Vault entries; verify with read-only queries the columns, functions, grants and the scheduled job, and one successful run in `cron.job_run_details`
- [x] 4.2 Walk through on a phone and web against the cloud: delete a test space as last member, restore it, delete it again and confirm with the user that it is purged after 24 h (rows and files); verify that `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check` and `pnpm supabase test db` pass
