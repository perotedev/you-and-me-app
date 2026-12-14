# Design

## Context

- `leave_couple(couple_id)` (change 3) removes the caller's membership and, when nobody is
  left, `delete from couples`, which cascades to members, invites, chapters, milestones
  and (after change 5) moments and media rows. Storage files are not touched.
- Every table is read through `is_couple_member(couple_id)`, so a space with no members is
  already invisible to everyone through RLS.
- Change 5 stores photos in the private bucket `media` under `{couple_id}/`. Supabase does
  not allow deleting `storage.objects` rows from SQL; files must be removed through the
  Storage API.
- `openspec/config.yaml` lists `pg_cron` in the stack; `pg_net` and Vault are available on
  Supabase (local and cloud).
- Project rule: Edge Functions verify the user's JWT. A scheduled job has no user (see
  decision 5).

## Goals / Non-Goals

**Goals:**
- Soft delete for a space whose last member leaves, restorable by that person for 24 hours.
- Guaranteed permanent deletion of rows and files within 25 hours.
- No change for a space that still has a member.

**Non-Goals:**
- Longer retention, restore by others, account deletion, Google Drive files (change 6).

## Decisions

### 1. Data model

```
couples
  + deleted_at  timestamptz null
  + deleted_by  uuid null
  + check ((deleted_at is null) = (deleted_by is null))
  + index couples_deleted (deleted_at) where deleted_at is not null
```

`deleted_by` has no foreign key: an `on delete set null` would break the pair check once
that account is deleted (account-deletion handles its spaces itself). Clients have no grant
on the new columns. RLS is unchanged: with no members, the space and
everything in it are already unreachable.

### 2. Leaving and restoring

- `leave_couple`: when the caller is the last member, instead of deleting it sets
  `deleted_at = now()`, `deleted_by = caller`, deletes the couple's open invites (not yet accepted;
  accepted ones are history), and still
  returns `'deleted'`. The other branch (partner leaves) is unchanged.
- `accept_invite` refuses a code whose couple has `deleted_at` set (same error as an invalid
  code, so nothing leaks).
- `restore_couple(couple_id)` (security definer, `authenticated` only): requires
  `deleted_by = auth.uid()` and `deleted_at > now() - interval '24 hours'`, and that the
  caller belongs to no couple; then re-inserts the caller as member and clears both
  columns. Errors: `not_found` (wrong person, unknown id or purged — one code so others
  learn nothing), `expired`, `already_in_couple`.
- `my_deleted_couple()` (security definer, `authenticated`): returns `id`, `name`,
  `deleted_at` and `restore_until` (`deleted_at + 24 hours`, so the app does no date math) of the caller's space still inside the 24 hours, or nothing. Onboarding
  uses it; RLS cannot show the row because the caller is no longer a member.

### 3. Purge in SQL

- `expired_deleted_couples()` returns ids with `deleted_at <= now() - interval '24 hours'`
  and no members.
- `purge_couple(couple_id)` deletes the couple only if it is still expired and memberless;
  the existing cascades remove every row linked to it (members, invites, chapters,
  milestones, moments, media, and any future table that references `couples` with
  `on delete cascade`, which stays the rule for new tables).
- Both are `security definer`, executable only by `service_role` (revoked from `public`,
  `anon`, `authenticated`).

### 4. Edge Function `purge-deleted-couples`

For each id from `expired_deleted_couples()`: list `media/{id}/` page by page (100 per
page) and remove the files; only when the folder is empty, call `purge_couple(id)`. A
failure leaves that couple for the next run. Responds with counts only; logs no names,
ids of files or URLs.

### 5. Scheduling and authentication

- Migration enables `pg_cron` and `pg_net` and schedules `purge-deleted-couples` hourly
  (`cron.schedule` by name, so rerunning replaces it). The job reads the function URL and a
  secret from Vault (`purge_function_url`, `purge_secret`) and calls it with
  `net.http_post` and `Authorization: Bearer <secret>`, through
  `public.request_couple_purge()` (security definer, no client grant), so the job command
  stays one line and the function can be tested. When the Vault entries are missing
  (fresh local stack), the job does nothing.
- **Exception to "Edge Functions verify the user's JWT":** this function has no user. It is
  deployed with `verify_jwt = false` and accepts only a request whose bearer token equals
  `PURGE_SECRET` (constant-time compare), and it accepts no input. Alternative rejected:
  storing the service-role key in Vault for the job — a leak would expose far more.
- The same secret is set in two places by the user (never committed): Vault (SQL editor) and
  the function's secrets (`supabase secrets set`). README documents the steps.

### 6. App

- Onboarding (`onboarding/index`) calls `my_deleted_couple()`; when it returns a space it
  shows a card: "‘{{name}}’ was deleted. You can restore it until {{time}}." with
  "Restore". `{{time}}` uses a new shared `formatDateTime` (day, month, hour, minute in the
  device locale). Restoring calls `restore_couple`, refreshes the couple and goes home.
- The last-member leave confirmation text changes to the 24-hour wording in en, pt-BR, es.
- The leave confirmation moves from an inline box in Settings to the shared `ConfirmDialog`
  modal, the same one used to delete a moment or a photo (feedback from the device test).
- Errors map through the existing couple error keys plus `expired` and
  `already_in_couple`.

## Risks / Trade-offs

- [Cron or function down] → spaces wait for the next successful run; each run purges all
  expired spaces, so it catches up. The README explains how to check `cron.job_run_details`.
- [Deleted space still counts as data for 25 hours] → intended; it is invisible.
- [A table added later without `on delete cascade` to couples] → the purge would fail on
  it; new migrations keep the cascade rule, and pgTAP checks that a purged couple leaves no
  rows in the known tables.

## Migration Plan

1. Migration (idempotent): columns and check, index, replaced `leave_couple` and
   `accept_invite`, `restore_couple`, `my_deleted_couple`, purge functions, grants,
   extensions, cron job. 2. `pnpm db:types`. 3. Deploy the function with its secret; set
   the Vault entries. Rollback: unschedule the job; restored behavior requires the previous
   `leave_couple` definition.
