# Proposal

## Why

The web is now the only app, but Settings still cannot delete the account or change the
space's "Together since" date, and it sends people to "change these in the app", which no
longer exists. The user asked for both now; they are part of step 4 of the web migration
(couple and account), brought forward.

## What Changes

- **"Our space" section in Settings**, right after the profile: the space's name and its
  "Together since" date, edited together and saved with the same rules as creating a
  space (name required, at most 80 characters; date required, valid, not in the future).
  The Home counter follows the new date when it counts from "Together since". Both members
  can edit it.
- **Delete account** in the Account section: a confirmation that explains what happens
  (alone: the account and the whole space are deleted; with a partner: the partner keeps
  the space), asks the person to type the confirmation word of their language (EXCLUIR,
  DELETE, ELIMINAR), then deletes the account. This device signs out and the sign-in screen
  says the account was deleted. On failure, the person stays signed in and can try again.
- **The "change these in the app" list** becomes "Coming soon to the web" and lists only
  what is still missing: profile photo, leaving the couple, Google Drive and reminders on
  the device.
- The profile stays the first section of Settings.

Out of scope (rest of step 4): leaving the couple, storage usage and Google Drive.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-preview`: the Settings requirement gains "Our space" and account deletion, and its
  list of what is missing changes.

## Impact

- `apps/web`: Settings (two sections and a confirmation dialog), the sign-in screen's
  "account deleted" notice, and small actions wrapping `update_couple` and the
  `delete-account` function.
- `packages/shared`: existing schemas (`coupleDetailsSchema`, `matchesConfirmWord`,
  `deleteAccountRequestSchema`) and texts; new keys only for the section title, the hint,
  and the renamed list, in en, pt-BR and es.
- Backend: no change. `update_couple` checks membership; `delete-account` verifies the JWT,
  takes the person out of their couple with the leaving rules, purges a space left without
  members, removes files and deletes the auth user (already tested).
- RLS: unchanged. Cost: none. Privacy: deleting the account removes the person's data as
  in the app; nothing new is stored.
- The in-flight `web-photos` change also modifies the Settings requirement; its delta must
  be rebased on this one before it is archived.
