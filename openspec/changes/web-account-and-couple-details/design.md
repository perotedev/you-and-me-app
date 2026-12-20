# Design

## Context

- The backend is in place from the Expo app: `update_couple(couple_id, name, started_on)`
  (member check, `validate_couple_details`, tested in `supabase/tests/couples.test.sql`)
  and the `delete-account` Edge Function (verifies the JWT, accepts `{ confirm: true }`,
  takes the person out of their couple with the leaving rules, purges a space left without
  members, removes files and Drive links, deletes the auth user; tested in
  `account_deletion.test.sql`). It uses the shared CORS helpers, like `send-invite`, which
  the web already calls.
- `packages/shared` has `coupleDetailsSchema`, `matchesConfirmWord`,
  `deleteAccountRequestSchema` and the texts `couple.*` and `account.delete.*`,
  `account.deleted`, `account.errors.deleteFailed` in en, pt-BR and es.
- The web has `ConfirmDialog` (focus trap, Esc, backdrop) but no field inside it, and
  `TextField`/`DateField` for forms. Settings sections share `Section` and `Choice`.

## Goals / Non-Goals

**Goals:** edit the space's name and "Together since"; delete the account safely; keep the
profile first in Settings; stop pointing to the retired app.

**Non-Goals:** leaving the couple, storage usage, Google Drive, profile photo.

## Decisions

### Actions

`apps/web/src/couple/actions.ts` gets `updateCouple(coupleId, details)` (copied from the
app). `apps/web/src/auth/deleteAccount.ts` gets `deleteAccount()`, which invokes
`delete-account` with `{ confirm: true }` and returns whether `deleted` is true, and
`leaveDeletedAccount()`, which turns this device's push off, signs out locally
(`scope: 'local'`, the server session is already gone) and opens `/sign-in?deleted=1`.
Unit tests with the mocked client, like the existing actions tests.

### "Our space" section

Second section of Settings (after the profile, before the invite panel and the counter).
A small form with `TextField` (name, max 80) and `DateField` ("Together since", max
today), filled from `couple`, and a Save button enabled only when something changed. It
validates with `coupleDetailsSchema`, shows field errors with `coupleFormErrorKey`, calls
`updateCouple`, then `auth.refresh()` so the Home counter and the names update. Texts:
`couple.title`-like section title; a new key `web.settings.space.title` ("Our space" /
"Nosso espaço" / "Nuestro espacio") so the app's `couple.title` ("Couple") is not reused
with a different meaning; field labels and save reuse `couple.nameLabel`,
`couple.startedOnLabel`, `couple.save`; success reuses `web.settings.saved`.

### Delete account

A "Delete account" button in the Account section, below sign-out, styled as a quiet
destructive link. It opens a dialog: `account.delete.title`, `bodyPartner` (with the
partner's name) or `bodyAlone`, a text field labeled `account.delete.prompt` with the word
`account.delete.word`, Cancel and `account.delete.confirm`. The confirm button stays
disabled until `matchesConfirmWord` passes and while deleting. `ConfirmDialog` gets an
optional `children` slot rendered between the body and the buttons, and an optional
`confirmDisabled`, so the same focus trap and Esc behavior apply. On failure the dialog
stays open with `account.errors.deleteFailed`.

### Account deleted notice

The sign-in screen reads `deleted=1` from the URL and shows `account.deleted` in a status
line above the form, then removes the parameter so a reload does not show it again.

### "Coming soon" list

`web.settings.inApp` is renamed in place: title "Coming soon to the web" / "Em breve na
web" / "Próximamente en la web", items "Profile photo, leaving the couple, Google Drive and
celebration reminders on the device." (and the pt-BR and es versions).

## Risks / Trade-offs

- **Deleting is permanent:** the typed word plus the explanation match the app, and the
  server keeps the leaving rules, so a partner never loses the space.
- **`web-photos` overlap:** that change also modifies the Settings requirement; its delta
  is updated to include this change's text before it is archived (task 3.2).
