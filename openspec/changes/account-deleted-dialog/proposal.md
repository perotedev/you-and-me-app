# Proposal

## Why

After deleting their account, a person lands on sign-in with the notice "Your account was
deleted" shown as a small band above the form. The user tested it and wants it as a
dialog, like the other confirmations in the app, so it is clearly seen. On web the notice
also stays in the address (`?deleted=1`), so a reload shows it again.

This is a small follow-up to `account-deletion` (archived). It runs before roadmap change 6
(`google-drive-storage`).

## What Changes

- The notice on sign-in becomes a modal dialog with an "OK" button, using the shared
  `Dialog`.
- When the dialog closes, the `deleted` parameter is removed from the route, so it shows
  only once.

Out of scope: toasts or any other notice in the app.

## Capabilities

### New Capabilities
(none)

### Modified Capabilities
- `user-auth`: "Deleting the account" now says the sign-in screen shows a dialog, once.

## Impact

- **App:** `(auth)/sign-in.tsx` and one new translation key (`account.deletedOk`) in en,
  pt-BR and es.
- **RLS, database and functions:** none.
- **Cost:** none.
- **Privacy:** none.
- **Dependencies:** none.
