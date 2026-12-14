# Proposal

## Why

`sign-out-anywhere` put a bar above every signed-in screen whose only content is "Sign out".
On a phone it takes a strip of every screen for a control that is rarely used. The real
need behind it was narrower: a person stuck on the "create or join a space" screen had no
way back and no way to Settings, so they could not sign out. What matters is that every
signed-in screen leads to Settings, where "Sign out" already lives.

This is a follow-up to `sign-out-anywhere` (roadmap phase 1, accounts), placed after
`photo-gallery` and before `profile-editing`.

## What Changes

- **Removed:** the account bar above signed-in screens (and its "Sign out" link). Screens
  get that space back; the top safe-area inset the bar used to add is kept, so content
  still clears the status bar and notch.
- Every signed-in screen has a path to Settings in at most two steps:
  - Screens before the couple's home, which have no other way out, show a "Settings" link
    at the top: the first-access step (name and gender), the "create or join a space"
    screen, and creating or joining a space (which already go back to it).
  - Home shows "Settings" at the top instead of at the bottom of the page.
  - Screens inside the space (story, moments, forms, gallery) keep their "Back", which
    leads to home.
- Settings always has a way back: a "Back" link at the top that returns to the previous
  screen, or to the right home for the person's state when Settings was opened directly
  (for example, a reload on web). It replaces the native header, so all screens share one
  look.
- "Sign out" stays only in Settings' account section, with the same confirmation.

Out of scope: a tab bar or menu, icons, moving other Settings sections, and the
profile-editing entry points (change `profile-editing`).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `user-auth`: "Session lifetime and sign-out" no longer requires "Sign out" on every
  screen; it requires a path to Settings from every signed-in screen.
- `app-settings`: adds "Reaching Settings" (where the entry points are) and "Leaving
  Settings" (its "Back").

## Impact

- **Code:** `apps/app/src/app/_layout.tsx` (drop `AccountBar`, keep the top inset),
  `auth/AccountBar.tsx` removed, `SignOutControl` loses its `bar` variant; a small shared
  `SettingsLink`; `complete-profile.tsx`, `onboarding/index.tsx`, `(app)/index.tsx` and
  `settings.tsx` updated; translation keys in en, pt-BR and es.
- **RLS and data model:** none.
- **Cost:** none (no storage, bandwidth or AI calls).
- **Privacy:** none. Settings shows the same information as today.
