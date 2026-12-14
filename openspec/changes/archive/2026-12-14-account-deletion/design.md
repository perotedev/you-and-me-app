# Design

## Context

- Every reference to `auth.users` already has a delete rule:
  - `profiles`, `couple_members` and `invite_attempts` cascade;
  - `created_by` and `uploaded_by` (couples, invites, chapters, milestones, moments,
    media) and `accepted_by` are set to null;
  - `couples.former_partner_id` and `couples.deleted_by` have no foreign key, on purpose.

  Deleting the auth user is therefore safe for the rows. What it does not do:
  - follow the couple rules (the partner branch of `leave_couple`, which sets
    `former_partner_id`; a memberless space left behind);
  - remove files in Storage.
- Files live in two buckets:
  - `media/{couple_id}/…` (moment photos and thumbnails);
  - `avatars/{user_id}/…` (profile photos).

  Rows in `storage.objects` must be removed through the Storage API so the files go too.
- `couple-space-deletion-grace` added:
  - `deleted_at` and `deleted_by` on couples;
  - `purge_couple(couple_id)`, which deletes a memberless space only after 24 hours;
  - the `purge-deleted-couples` function, which removes `media/{id}/` files page by page.
- Edge Functions share `_shared/http.ts`, whose `caller(request)` verifies the user's JWT and
  returns the user and a service-role client.
- Sign-in has no password (e-mail link or Google), so there is nothing to re-enter as a
  check. A typed word guards against a wrong tap.

## Goals / Non-Goals

**Goals:**
- A person deletes their own account from Settings.
- Nothing personal stays behind, except authorless items in a space a partner still uses.

**Non-Goals:**
- An undo window for the account.
- Revoking other devices' sessions at once.
- Data export.
- Drive files.

## Decisions

### 1. Data model

No table or column changes, and no RLS policy changes. New functions:

```
prepare_account_deletion(user_id uuid) returns setof uuid
  security definer, execute: service_role only
purge_couple(couple_id uuid, immediate boolean default false) returns boolean
  replaces purge_couple(uuid); with immediate = true it skips the 24-hour check
  but still requires the space to be deleted (deleted_at set) and memberless;
  execute: service_role only
```

### 2. `prepare_account_deletion(user_id)`

In one transaction:
- If the person is a member of a couple, they leave it with the same rules as
  `leave_couple`, applied to `user_id` instead of `auth.uid()`:
  - **the partner stays:** `former_partner_id = user_id`, `partner_joined_at = null`;
  - **they were the last member:** `deleted_at = now()`, `deleted_by = user_id`, and the open
    invites are deleted.

  The shared body moves to an internal function
  `leave_couple_as(couple_id, user_id)` (no client grant). `leave_couple` calls it with
  `auth.uid()`, so both paths stay identical.
- Returns the ids of memberless spaces with `deleted_by = user_id` and `deleted_at` set.
  These are the one just deleted and any older one still in its 24-hour window.

It is safe to call twice: the second call finds no membership and returns the same
still-unpurged spaces.

### 3. Edge Function `delete-account`

`verify_jwt` stays on (default).

1. `caller(request)` → 401 `not_authenticated` without a valid user.
2. The body is validated with a Zod schema in `packages/shared`, mirrored in `_shared`:
   `{ confirm: true }`. Anything else → 400 `invalid_input`. The confirmation word itself is
   a UI guard. The server only needs an explicit intent, so a stray empty POST does
   nothing. The user id always comes from the JWT; the body names nothing.
3. `rpc('prepare_account_deletion', { user_id })`.
4. For each returned space: remove the `media/{id}/` files page by page (100 per page, as
   in the purge function), then `rpc('purge_couple', { couple_id, immediate: true })`. The
   listing and removal helper moves to `_shared/storage.ts` and is reused by
   `purge-deleted-couples`.
5. Remove the `avatars/{user_id}/` files the same way.
6. `admin.auth.admin.deleteUser(user_id)`. This cascades the profile, membership rows and
   invite attempts, and sets authorship to null.
7. Reply 200 `{ deleted: true }`.

Any failure in steps 3–6 replies 500 `delete_failed` and stops before deleting the user.
Retrying is safe:
- step 3 is repeatable;
- removed files stay removed;
- purged spaces are not listed again.

If the person gives up after a failure, their space stays deleted and restorable for 24
hours and is then purged by the hourly job. This is the same as leaving.

Logs: none with ids, names, tokens or URLs.

### 4. App

- `settings.tsx` account section:
  - a `variant="link"` button "Delete account" (`testID="delete-account"`) under
    `SignOutControl`;
  - shown to every signed-in person, with or without a couple.
- `DeleteAccountDialog` (in `auth/`):
  - built on `Dialog` (the same modal as `ConfirmDialog`);
  - body text: what will be deleted, with a different sentence when the person has a
    partner ("Your partner keeps the space and everything in it") or not ("Your space and
    everything in it will be deleted now");
  - a text field for the word and the destructive button, disabled until
    `matchesConfirmWord(input, locale)` is true, plus "Cancel".
  - `matchesConfirmWord` lives in `packages/shared` with unit tests. It trims, compares
    case-insensitively with `toLocaleUpperCase` and uses the word from the locale file
    (`account.delete.word`).
- On success:
  - `supabase.auth.signOut({ scope: 'local' })`, because the server session is gone and a
    global sign-out would fail;
  - navigate to sign-in with a one-time notice "Your account was deleted".

  The notice is passed as a route param `?deleted=1` and read by the sign-in screen.
- On failure the dialog shows `account.errors.deleteFailed` and stays open.
- New keys in en, pt-BR and es:
  - `account.delete.button`, `.title`, `.bodyAlone`, `.bodyPartner`, `.word`, `.prompt`,
    `.confirm`;
  - `account.deleted`;
  - `account.errors.deleteFailed`.

### 5. Alternatives considered

- **Delete the auth user from SQL with a trigger doing the rest.** Rejected: Storage files
  need the Storage API, and a DB trigger cannot call it reliably.
- **Grace period for the account.** The user chose immediate deletion. Their space cannot
  be restored by anyone once the account is gone.
- **Client-side calls with the user's token.** Rejected: deleting an auth user needs the
  service role.

## Risks / Trade-offs

- **Another device keeps a valid access token for up to an hour.** RLS finds no
  membership or profile, so it sees nothing. The refresh fails and it signs out.
- **A partial failure after files were removed but before the user was deleted.** The
  person still has an account with a purged or empty space. Retrying finishes the
  deletion. The dialog says to try again.
- **The remaining partner cannot invite anyone.** Reinvite only accepts the former partner,
  whose account no longer exists. This is current behavior, recorded as a Follow-up.
- **The same e-mail signs up again.** It gets a fresh account. Nothing links it to the old
  data.

## Migration Plan

1. Migration (idempotent):
   - `leave_couple_as` and `leave_couple` calling it;
   - `prepare_account_deletion`;
   - the new `purge_couple(uuid, boolean)` replacing the one-argument version, with grants
     for `service_role` only.

   `purge-deleted-couples` keeps calling `purge_couple(couple_id)`, which still works
   through the default argument.
2. Deploy `delete-account`, and redeploy `purge-deleted-couples` for the shared storage
   helper. No new secrets.
3. Rollback: drop the new functions and restore the previous `purge_couple`. Accounts
   already deleted stay deleted.

## Open Questions / Follow-ups

- **Follow-up:** let a member whose former partner deleted their account invite a new
  person, either by clearing `former_partner_id` when that account no longer exists, or by
  showing "your partner deleted their account".
- **Follow-up:** signing out other devices at once (global sign-out from the server before
  deleting the user) if the pilot shows a need.
