# Proposal

## Why

Today "Sign out" exists only in Settings, and Settings is reachable only from home. A signed-in
person on the name step, in onboarding, on an invite link, in the story or in one of its forms
has no way to sign out, for example to switch accounts on a shared device or after signing in
with the wrong e-mail. The pilot couple hit this while testing. Settings also opens with the
language list, while what a member of a couple looks for first are the couple's details.

This is a small usability change between roadmap change 4 (chapters-and-milestones) and change
5 (moments-and-media-upload), like 1b was. It is done first so every screen added from change 5
on gets the sign-out control for free.

## What Changes

- Every screen a signed-in person can reach shows a "Sign out" control, whatever the sign-in
  state step (name, onboarding, invite, couple screens, Settings).
- Signing out asks once, inline, and says that unsaved changes on the screen are lost; after
  confirming it signs out even if a form is half filled or a save is in progress. Cancel keeps
  everything as it was.
- Signing out still ends only this device's session and returns to the sign-in screen.
- Settings is reordered: couple details at the top, then inviting the partner (when there is
  no partner yet), then the language, then the account (e-mail and sign-out). Leaving the
  couple stays inside the couple section.

Out of scope: a navigation menu or tab bar, signing out on all devices, account deletion,
changes to the sign-in screens (signed-out people keep the current screens).

## Capabilities

### New Capabilities
- `app-settings`: what Settings shows and in which order, for signed-in and signed-out people.

### Modified Capabilities
- `user-auth`: "Session lifetime and sign-out" now allows signing out from any signed-in screen,
  after one confirmation that warns about unsaved changes.

## Impact

- App only: a sign-out control shown by the root layout while signed in, a shared sign-out
  function (moved out of `settings.tsx`), Settings reordered, new translation keys in en,
  pt-BR and es.
- No database, RLS, Edge Function or dependency changes. No cost impact (no storage,
  bandwidth or AI calls).
- Privacy improves slightly: a person can always end the session on a shared device.
